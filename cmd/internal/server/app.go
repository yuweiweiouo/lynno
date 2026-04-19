package server

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/jsvm"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"
	toolrouter "github.com/pocketbase/pocketbase/tools/router"
	"github.com/spf13/cobra"

	"yuweiwei.ouo/pocketbase/internal/config"
)

type Runner func() error

type ShutdownFunc func(context.Context, <-chan struct{}) error

var errControllerAlreadyStarted = errors.New("controller already started")

type Controller struct {
	cfg      config.Config
	run      Runner
	check    HealthChecker
	shutdown ShutdownFunc

	runDone chan struct{}

	mu        sync.Mutex
	runErr    error
	startOnce bool

	stopOnce sync.Once
	stopErr  error
}

func NewController(cfg config.Config, run Runner, check HealthChecker, shutdown ShutdownFunc) *Controller {
	return &Controller{
		cfg:      cfg,
		run:      run,
		check:    check,
		shutdown: shutdown,
		runDone:  make(chan struct{}),
	}
}

func NewPocketBaseApp(cfg config.Config) *pocketbase.PocketBase {
	cobra.MousetrapHelpText = ""

	app := pocketbase.NewWithConfig(pocketbase.Config{
		HideStartBanner: true,
		DefaultDataDir:  cfg.DataDir,
	})
	migrationsDir := filepath.Join(app.DataDir(), "../pb_migrations")

	// 沿用既有 pb_migrations JS migration 結構，並在集合變更時自動產生 migration。
	jsvm.MustRegister(app, jsvm.Config{
		MigrationsDir: migrationsDir,
	})
	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
		Dir:          migrationsDir,
		TemplateLang: migratecmd.TemplateLangJS,
		Automigrate:  true,
	})

	app.RootCmd.SetArgs([]string{"serve", "--http", cfg.HTTPAddr})

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		bindPublicDirRoute(se.Router, defaultPublicDir(), true)
		return se.Next()
	})

	return app
}

func NewPocketBaseController(cfg config.Config) *Controller {
	app := NewPocketBaseApp(cfg)

	var mu sync.Mutex
	var server *http.Server
	serverReady := make(chan struct{})
	var serverReadyOnce sync.Once

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		mu.Lock()
		server = se.Server
		mu.Unlock()
		serverReadyOnce.Do(func() {
			close(serverReady)
		})

		return se.Next()
	})

	shutdown := newServerShutdown(func() *http.Server {
		mu.Lock()
		defer mu.Unlock()
		return server
	}, serverReady, func() error {
		event := &core.TerminateEvent{App: app}
		return app.OnTerminate().Trigger(event, func(e *core.TerminateEvent) error {
			return e.App.ResetBootstrapState()
		})
	})

	return NewController(
		cfg,
		app.Start,
		NewHTTPHealthChecker(&http.Client{}, cfg.HealthURL),
		shutdown,
	)
}

func bindPublicDirRoute(router *toolrouter.Router[*core.RequestEvent], publicDir string, indexFallback bool) {
	if router == nil || router.HasRoute(http.MethodGet, "/{path...}") {
		return
	}

	router.GET("/{path...}", apis.Static(os.DirFS(publicDir), indexFallback))
}

func defaultPublicDir() string {
	execPath, err := os.Executable()
	if err != nil {
		return "pb_public"
	}

	return filepath.Join(filepath.Dir(execPath), "pb_public")
}

func newServerShutdown(getServer func() *http.Server, serverReady <-chan struct{}, terminate func() error) ShutdownFunc {
	return func(ctx context.Context, runDone <-chan struct{}) error {
		if current := getServer(); current != nil {
			return current.Shutdown(ctx)
		}

		terminateErrCh := make(chan error, 1)
		go func() {
			terminateErrCh <- terminate()
		}()

		var terminateErr error

		for {
			if current := getServer(); current != nil {
				return current.Shutdown(ctx)
			}

			select {
			case err := <-terminateErrCh:
				terminateErr = err
				terminateErrCh = nil
			case <-serverReady:
			case <-runDone:
				return terminateErr
			case <-ctx.Done():
				waitErr := fmt.Errorf("pocketbase server not ready: %w", ctx.Err())
				if terminateErr != nil {
					return errors.Join(terminateErr, waitErr)
				}
				return waitErr
			}
		}
	}
}

func (c *Controller) Start(ctx context.Context) error {
	c.mu.Lock()
	if c.startOnce {
		c.mu.Unlock()
		return errControllerAlreadyStarted
	}
	c.startOnce = true
	c.mu.Unlock()

	go func() {
		defer close(c.runDone)
		err := c.run()
		c.mu.Lock()
		c.runErr = err
		c.mu.Unlock()
	}()

	if err := c.waitUntilHealthy(ctx); err != nil {
		cleanupCtx, cancel := c.cleanupContext()
		defer cancel()

		cleanupErr := c.stop(cleanupCtx)
		if cleanupErr != nil {
			return fmt.Errorf("start embedded pocketbase: %w", errors.Join(err, cleanupErr))
		}

		return fmt.Errorf("start embedded pocketbase: %w", err)
	}

	return nil
}

func (c *Controller) waitUntilHealthy(ctx context.Context) error {
	if c.cfg.HealthPoll <= 0 {
		return fmt.Errorf("wait for healthy: interval must be positive")
	}

	deadlineCtx, cancel := context.WithTimeout(ctx, c.cfg.HealthTimeout)
	defer cancel()

	ticker := time.NewTicker(c.cfg.HealthPoll)
	defer ticker.Stop()

	var lastErr error

	for {
		err := c.waitForHealth(deadlineCtx)
		if err == nil {
			return nil
		}
		lastErr = err

		select {
		case <-c.runDone:
			return lastErr
		default:
		}

		select {
		case <-deadlineCtx.Done():
			return fmt.Errorf("wait for healthy: %w", errors.Join(deadlineCtx.Err(), lastErr))
		case <-ticker.C:
		}
	}
}

func (c *Controller) Stop(ctx context.Context) error {
	return c.stop(ctx)
}

func (c *Controller) stop(ctx context.Context) error {
	c.stopOnce.Do(func() {
		if c.shutdown != nil {
			c.stopErr = c.shutdown(ctx, c.runDone)
		}
	})

	if err := c.waitForRunner(ctx); err != nil {
		if c.stopErr != nil {
			return errors.Join(c.stopErr, err)
		}
		return err
	}

	if c.stopErr != nil {
		return c.stopErr
	}

	return c.runnerError()
}

func (c *Controller) waitForRunner(ctx context.Context) error {
	select {
	case <-c.runDone:
		return nil
	case <-ctx.Done():
		return ctx.Err()
	}
}

func (c *Controller) cleanupContext() (context.Context, context.CancelFunc) {
	timeout := c.cfg.HealthTimeout
	if timeout <= 0 {
		timeout = time.Second
	}

	return context.WithTimeout(context.Background(), timeout)
}

func (c *Controller) waitForHealth(ctx context.Context) error {
	select {
	case <-c.runDone:
		if err := c.runnerError(); err != nil {
			return err
		}
		return fmt.Errorf("runner exited before healthy")
	default:
	}

	return c.check(ctx)
}

func (c *Controller) runnerError() error {
	c.mu.Lock()
	defer c.mu.Unlock()

	return c.runErr
}
