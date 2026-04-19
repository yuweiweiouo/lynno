package server

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/spf13/cobra"

	"yuweiwei.ouo/pocketbase/internal/config"
)

func TestControllerStartsRunnerAndWaitsForHealth(t *testing.T) {
	started := make(chan struct{}, 1)
	ctrl := NewController(config.Default(), func() error {
		started <- struct{}{}
		<-time.After(20 * time.Millisecond)
		return nil
	}, func(context.Context) error {
		return nil
	}, func(context.Context, <-chan struct{}) error {
		return nil
	})

	if err := ctrl.Start(context.Background()); err != nil {
		t.Fatalf("Start() error = %v", err)
	}

	select {
	case <-started:
	case <-time.After(100 * time.Millisecond):
		t.Fatal("runner was not started")
	}
}

func TestControllerStopCallsShutdownOnce(t *testing.T) {
	shutdownStarted := make(chan struct{}, 1)
	runnerReleased := make(chan struct{})
	shutdownCalls := 0

	ctrl := NewController(config.Default(), func() error {
		<-runnerReleased
		return nil
	}, func(context.Context) error {
		return nil
	}, func(context.Context, <-chan struct{}) error {
		shutdownCalls++
		shutdownStarted <- struct{}{}
		close(runnerReleased)
		return nil
	})

	if err := ctrl.Start(context.Background()); err != nil {
		t.Fatalf("Start() error = %v", err)
	}

	if err := ctrl.Stop(context.Background()); err != nil {
		t.Fatalf("Stop() first error = %v", err)
	}

	if err := ctrl.Stop(context.Background()); err != nil {
		t.Fatalf("Stop() second error = %v", err)
	}

	select {
	case <-shutdownStarted:
	case <-time.After(100 * time.Millisecond):
		t.Fatal("shutdown was not called")
	}

	if shutdownCalls != 1 {
		t.Fatalf("shutdownCalls = %d, want 1", shutdownCalls)
	}
}

func TestControllerStartCleansUpWhenHealthCheckFails(t *testing.T) {
	runnerReleased := make(chan struct{})
	shutdownCalled := make(chan struct{}, 1)

	ctrl := NewController(config.Default(), func() error {
		<-runnerReleased
		return nil
	}, func(context.Context) error {
		return errors.New("offline")
	}, func(context.Context, <-chan struct{}) error {
		shutdownCalled <- struct{}{}
		close(runnerReleased)
		return nil
	})

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()

	err := ctrl.Start(ctx)
	if err == nil {
		t.Fatal("Start() error = nil, want health failure")
	}

	if !strings.Contains(err.Error(), "offline") {
		t.Fatalf("Start() error = %v, want offline", err)
	}

	select {
	case <-shutdownCalled:
	case <-time.After(100 * time.Millisecond):
		t.Fatal("cleanup was not triggered")
	}
}

func TestControllerStopReturnsContextErrorWhenRunnerDoesNotExit(t *testing.T) {
	shutdownCalled := make(chan struct{}, 1)
	ctrl := NewController(config.Default(), func() error {
		select {}
	}, func(context.Context) error {
		return nil
	}, func(context.Context, <-chan struct{}) error {
		shutdownCalled <- struct{}{}
		return nil
	})

	if err := ctrl.Start(context.Background()); err != nil {
		t.Fatalf("Start() error = %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()

	done := make(chan error, 1)
	go func() {
		done <- ctrl.Stop(ctx)
	}()

	select {
	case err := <-done:
		if !errors.Is(err, context.DeadlineExceeded) {
			t.Fatalf("Stop() error = %v, want deadline exceeded", err)
		}
	case <-time.After(100 * time.Millisecond):
		t.Fatal("Stop() did not return on context timeout")
	}

	select {
	case <-shutdownCalled:
	case <-time.After(100 * time.Millisecond):
		t.Fatal("shutdown was not called")
	}
}

func TestControllerStartReturnsRunnerErrorWhenRunnerExitsEarly(t *testing.T) {
	cfg := config.Default()
	cfg.HealthPoll = 5 * time.Millisecond
	cfg.HealthTimeout = time.Second

	wantErr := errors.New("runner failed")
	ctrl := NewController(cfg, func() error {
		return wantErr
	}, func(context.Context) error {
		return errors.New("still starting")
	}, func(context.Context, <-chan struct{}) error {
		return nil
	})

	startedAt := time.Now()
	err := ctrl.Start(context.Background())
	if !errors.Is(err, wantErr) {
		t.Fatalf("Start() error = %v, want %v", err, wantErr)
	}

	if time.Since(startedAt) > 100*time.Millisecond {
		t.Fatalf("Start() took too long: %v", time.Since(startedAt))
	}
}

func TestControllerStartReturnsErrorWhenCalledTwice(t *testing.T) {
	runnerStarted := make(chan struct{}, 1)
	runnerReleased := make(chan struct{})
	runCalls := 0

	ctrl := NewController(config.Default(), func() error {
		runCalls++
		runnerStarted <- struct{}{}
		<-runnerReleased
		return nil
	}, func(context.Context) error {
		return nil
	}, func(context.Context, <-chan struct{}) error {
		close(runnerReleased)
		return nil
	})

	if err := ctrl.Start(context.Background()); err != nil {
		t.Fatalf("Start() first error = %v", err)
	}

	select {
	case <-runnerStarted:
	case <-time.After(100 * time.Millisecond):
		t.Fatal("runner was not started")
	}

	err := ctrl.Start(context.Background())
	if err == nil {
		t.Fatal("Start() second error = nil, want already started")
	}

	if !strings.Contains(err.Error(), "already started") {
		t.Fatalf("Start() second error = %v, want already started", err)
	}

	if runCalls != 1 {
		t.Fatalf("runCalls = %d, want 1", runCalls)
	}

	if err := ctrl.Stop(context.Background()); err != nil {
		t.Fatalf("Stop() error = %v", err)
	}
}

func TestNewServerShutdownWaitsWhenServerNotReady(t *testing.T) {
	runDone := make(chan struct{})
	shutdown := newServerShutdown(func() *http.Server {
		return nil
	}, make(chan struct{}), func() error {
		return nil
	})

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()

	startedAt := time.Now()
	err := shutdown(ctx, runDone)
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("shutdown() error = %v, want deadline exceeded", err)
	}

	if time.Since(startedAt) < 15*time.Millisecond {
		t.Fatalf("shutdown() returned too early: %v", time.Since(startedAt))
	}

	if !strings.Contains(err.Error(), "not ready") {
		t.Fatalf("shutdown() error = %v, want not ready", err)
	}
}

func TestNewPocketBaseControllerDisablesCobraMousetrap(t *testing.T) {
	old := cobra.MousetrapHelpText
	cobra.MousetrapHelpText = "cli-only"
	t.Cleanup(func() {
		cobra.MousetrapHelpText = old
	})

	_ = NewPocketBaseController(config.Default())

	if cobra.MousetrapHelpText != "" {
		t.Fatalf("cobra.MousetrapHelpText = %q, want empty string", cobra.MousetrapHelpText)
	}
}

func TestNewPocketBaseAppRegistersMigrateCommand(t *testing.T) {
	cfg := config.Default()
	cfg.DataDir = filepath.Join(t.TempDir(), "pb_data")

	app := NewPocketBaseApp(cfg)

	for _, cmd := range app.RootCmd.Commands() {
		if cmd.Name() == "migrate" {
			return
		}
	}

	t.Fatal("migrate command not registered")
}

func TestBindPublicDirRouteServesIndexFile(t *testing.T) {
	publicDir := t.TempDir()

	err := os.WriteFile(filepath.Join(publicDir, "index.html"), []byte("lynno home"), 0o644)
	if err != nil {
		t.Fatalf("WriteFile() error = %v", err)
	}

	app := core.NewBaseApp(core.BaseAppConfig{})
	router, err := apis.NewRouter(app)
	if err != nil {
		t.Fatalf("NewRouter() error = %v", err)
	}

	bindPublicDirRoute(router, publicDir, true)

	mux, err := router.BuildMux()
	if err != nil {
		t.Fatalf("BuildMux() error = %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d; body = %q", rec.Code, http.StatusOK, rec.Body.String())
	}

	if !strings.Contains(rec.Body.String(), "lynno home") {
		t.Fatalf("body = %q, want index content", rec.Body.String())
	}
}
