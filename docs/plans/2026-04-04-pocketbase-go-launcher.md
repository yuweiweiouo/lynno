# PocketBase Go Launcher Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 將 `scripts/` 的 PocketBase 啟動流程改為 `cmd/` 內的 Go Windows 啟動器，直接內嵌 PocketBase 並輸出可雙擊執行的 `.exe`。

**Architecture:** 在 `cmd/` 內建立 `config`、`server`、`launcher` 三個內部套件。`server` 負責以 `pocketbase.NewWithConfig` 啟動與停止內嵌服務，`launcher` 負責 Windows 單例、系統匣、瀏覽器開啟與錯誤提示，`main.go` 只負責組裝流程。

**Tech Stack:** Go 1.25、`github.com/pocketbase/pocketbase`、`golang.org/x/sys/windows`、`github.com/getlantern/systray`

---

### Task 1: Port default settings and health polling

**Files:**
- Create: `cmd/internal/config/config.go`
- Create: `cmd/internal/config/config_test.go`
- Create: `cmd/internal/server/health.go`
- Create: `cmd/internal/server/health_test.go`

**Step 1: Write the failing config test**

```go
package config

import "testing"

func TestDefaultConfig(t *testing.T) {
	cfg := Default()

	if cfg.AppName != "Lynno" {
		t.Fatalf("AppName = %q, want %q", cfg.AppName, "Lynno")
	}

	if cfg.HealthURL != "http://127.0.0.1:8090/api/health" {
		t.Fatalf("HealthURL = %q", cfg.HealthURL)
	}

	if cfg.AdminURL != "http://localhost:8090/" {
		t.Fatalf("AdminURL = %q", cfg.AdminURL)
	}

	if cfg.BackofficeURL != "http://localhost:8090/_/" {
		t.Fatalf("BackofficeURL = %q", cfg.BackofficeURL)
	}

	if cfg.HTTPAddr != "127.0.0.1:8090" {
		t.Fatalf("HTTPAddr = %q", cfg.HTTPAddr)
	}
}
```

**Step 2: Run test to verify it fails**

Run: `go test ./internal/config -run TestDefaultConfig -count=1`
Expected: FAIL with `undefined: Default`

**Step 3: Write minimal config implementation**

```go
package config

import "time"

type Config struct {
	AppName       string
	MutexName     string
	HTTPAddr      string
	HealthURL     string
	AdminURL      string
	BackofficeURL string
	DataDir       string
	HealthTimeout time.Duration
	HealthPoll    time.Duration
}

func Default() Config {
	return Config{
		AppName:       "Lynno",
		MutexName:     `Local\LynnoLauncher8090`,
		HTTPAddr:      "127.0.0.1:8090",
		HealthURL:     "http://127.0.0.1:8090/api/health",
		AdminURL:      "http://localhost:8090/",
		BackofficeURL: "http://localhost:8090/_/",
		DataDir:       "pb_data",
		HealthTimeout: 15 * time.Second,
		HealthPoll:    250 * time.Millisecond,
	}
}
```

**Step 4: Run test to verify it passes**

Run: `go test ./internal/config -run TestDefaultConfig -count=1`
Expected: PASS

**Step 5: Write the failing health polling test**

```go
package server

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestWaitForHealthySucceedsAfterRetry(t *testing.T) {
	attempts := 0
	err := WaitForHealthy(context.Background(), 50*time.Millisecond, 5*time.Millisecond, func(context.Context) error {
		attempts++
		if attempts < 3 {
			return errors.New("offline")
		}
		return nil
	})

	if err != nil {
		t.Fatalf("WaitForHealthy() error = %v", err)
	}

	if attempts != 3 {
		t.Fatalf("attempts = %d, want 3", attempts)
	}
}

func TestWaitForHealthyTimesOut(t *testing.T) {
	err := WaitForHealthy(context.Background(), 20*time.Millisecond, 5*time.Millisecond, func(context.Context) error {
		return errors.New("offline")
	})

	if err == nil {
		t.Fatal("WaitForHealthy() error = nil, want timeout")
	}
}
```

**Step 6: Run test to verify it fails**

Run: `go test ./internal/server -run TestWaitForHealthy -count=1`
Expected: FAIL with `undefined: WaitForHealthy`

**Step 7: Write minimal health implementation**

```go
package server

import (
	"context"
	"fmt"
	"net/http"
	"time"
)

type HealthChecker func(context.Context) error

func WaitForHealthy(ctx context.Context, timeout time.Duration, interval time.Duration, check HealthChecker) error {
	deadlineCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	for {
		if err := check(deadlineCtx); err == nil {
			return nil
		}

		select {
		case <-deadlineCtx.Done():
			return fmt.Errorf("wait for healthy: %w", deadlineCtx.Err())
		case <-ticker.C:
		}
	}
}

func NewHTTPHealthChecker(client *http.Client, healthURL string) HealthChecker {
	return func(ctx context.Context) error {
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, healthURL, nil)
		if err != nil {
			return err
		}

		resp, err := client.Do(req)
		if err != nil {
			return err
		}
		defer resp.Body.Close()

		if resp.StatusCode >= http.StatusBadRequest {
			return fmt.Errorf("health status %d", resp.StatusCode)
		}

		return nil
	}
}
```

**Step 8: Run test to verify it passes**

Run: `go test ./internal/server -run TestWaitForHealthy -count=1`
Expected: PASS

**Step 9: Commit**

```bash
git add cmd/internal/config/config.go cmd/internal/config/config_test.go cmd/internal/server/health.go cmd/internal/server/health_test.go
git commit -m "test: add launcher config and health polling coverage"
```

### Task 2: Embed PocketBase lifecycle behind a controller

**Files:**
- Create: `cmd/internal/server/app.go`
- Create: `cmd/internal/server/app_test.go`
- Modify: `cmd/go.mod`

**Step 1: Write the failing controller test**

```go
package server

import (
	"context"
	"testing"
	"time"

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
	}, func() error {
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
```

**Step 2: Run test to verify it fails**

Run: `go test ./internal/server -run TestControllerStartsRunnerAndWaitsForHealth -count=1`
Expected: FAIL with `undefined: NewController`

**Step 3: Write minimal controller implementation**

```go
package server

import (
	"context"
	"fmt"
	"net/http"
	"sync"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/core"

	"yuweiwei.ouo/pocketbase/internal/config"
)

type Controller struct {
	cfg       config.Config
	run       func() error
	check     HealthChecker
	shutdown  func() error
	errCh     chan error
	stopOnce  sync.Once
}

func NewController(cfg config.Config, run func() error, check HealthChecker, shutdown func() error) *Controller {
	return &Controller{cfg: cfg, run: run, check: check, shutdown: shutdown, errCh: make(chan error, 1)}
}

func NewPocketBaseController(cfg config.Config) *Controller {
	app := pocketbase.NewWithConfig(pocketbase.Config{
		HideStartBanner: true,
		DefaultDataDir:  cfg.DataDir,
	})

	app.RootCmd.SetArgs([]string{"serve", "--http", cfg.HTTPAddr})

	run := func() error {
		return app.Start()
	}

	check := NewHTTPHealthChecker(&http.Client{}, cfg.HealthURL)

	shutdown := func() error {
		te := &core.TerminateEvent{App: app}
		return app.OnTerminate().Trigger(te, func(e *core.TerminateEvent) error {
			return e.App.ResetBootstrapState()
		})
	}

	return NewController(cfg, run, check, shutdown)
}

func (c *Controller) Start(ctx context.Context) error {
	go func() {
		c.errCh <- c.run()
	}()

	if err := WaitForHealthy(ctx, c.cfg.HealthTimeout, c.cfg.HealthPoll, c.check); err != nil {
		return fmt.Errorf("start embedded pocketbase: %w", err)
	}

	return nil
}

func (c *Controller) Stop() error {
	var err error
	c.stopOnce.Do(func() {
		err = c.shutdown()
	})
	return err
}
```

**Step 4: Run test to verify it passes**

Run: `go test ./internal/server -run TestControllerStartsRunnerAndWaitsForHealth -count=1`
Expected: PASS

**Step 5: Run package tests to keep green**

Run: `go test ./internal/server -count=1`
Expected: PASS

**Step 6: Commit**

```bash
git add cmd/internal/server/app.go cmd/internal/server/app_test.go cmd/go.mod cmd/go.sum
git commit -m "feat: embed PocketBase server lifecycle in Go launcher"
```

### Task 3: Add Windows launcher primitives

**Files:**
- Create: `cmd/internal/launcher/browser_windows.go`
- Create: `cmd/internal/launcher/mutex_windows.go`
- Create: `cmd/internal/launcher/message_windows.go`
- Create: `cmd/internal/launcher/console_windows.go`
- Create: `cmd/internal/launcher/launcher.go`
- Create: `cmd/internal/launcher/launcher_test.go`

**Step 1: Write the failing launcher flow test**

```go
package launcher

import "testing"

func TestRunOpensAdminImmediatelyWhenAnotherInstanceExists(t *testing.T) {
	opened := ""
	app := App{
		AcquireSingleInstance: func() (ReleaseFunc, bool, error) {
			return nil, false, nil
		},
		OpenURL: func(url string) error {
			opened = url
			return nil
		},
		AdminURL: "http://localhost:8090/",
	}

	if err := app.Run(); err != nil {
		t.Fatalf("Run() error = %v", err)
	}

	if opened != app.AdminURL {
		t.Fatalf("opened = %q, want %q", opened, app.AdminURL)
	}
}
```

**Step 2: Run test to verify it fails**

Run: `go test ./internal/launcher -run TestRunOpensAdminImmediatelyWhenAnotherInstanceExists -count=1`
Expected: FAIL with `undefined: App`

**Step 3: Write minimal launcher flow implementation**

```go
package launcher

import "fmt"

type ReleaseFunc func()

type App struct {
	AdminURL              string
	AcquireSingleInstance func() (ReleaseFunc, bool, error)
	OpenURL               func(string) error
	StartServer           func() error
	RunTray               func() error
	ShowError             func(string) error
	HideConsole           func() error
}

func (a App) Run() error {
	release, acquired, err := a.AcquireSingleInstance()
	if err != nil {
		return fmt.Errorf("acquire single instance: %w", err)
	}
	if !acquired {
		return a.OpenURL(a.AdminURL)
	}
	defer release()

	if a.HideConsole != nil {
		_ = a.HideConsole()
	}

	if err := a.StartServer(); err != nil {
		return err
	}

	if err := a.OpenURL(a.AdminURL); err != nil {
		return err
	}

	if a.RunTray != nil {
		return a.RunTray()
	}

	return nil
}
```

**Step 4: Add Windows-specific helpers**

```go
package launcher

import (
	"fmt"
	"os/exec"

	"golang.org/x/sys/windows"
)

func OpenURL(url string) error {
	cmd := exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	if err := cmd.Start(); err != nil {
		return fmt.Errorf("open %s: %w", url, err)
	}
	return nil
}

func AcquireSingleInstance(name string) (ReleaseFunc, bool, error) {
	ptr, err := windows.UTF16PtrFromString(name)
	if err != nil {
		return nil, false, err
	}

	h, err := windows.CreateMutex(nil, true, ptr)
	if err != nil {
		return nil, false, err
	}

	if windows.GetLastError() == windows.ERROR_ALREADY_EXISTS {
		windows.CloseHandle(h)
		return nil, false, nil
	}

	return func() {
		windows.ReleaseMutex(h)
		windows.CloseHandle(h)
	}, true, nil
	}
```

**Step 5: Run test to verify it passes**

Run: `go test ./internal/launcher -run TestRunOpensAdminImmediatelyWhenAnotherInstanceExists -count=1`
Expected: PASS

**Step 6: Commit**

```bash
git add cmd/internal/launcher/browser_windows.go cmd/internal/launcher/mutex_windows.go cmd/internal/launcher/message_windows.go cmd/internal/launcher/console_windows.go cmd/internal/launcher/launcher.go cmd/internal/launcher/launcher_test.go
git commit -m "feat: add Windows launcher primitives"
```

### Task 4: Wire tray actions and main entrypoint

**Files:**
- Create: `cmd/internal/launcher/tray_windows.go`
- Modify: `cmd/main.go`
- Modify: `cmd/go.mod`

**Step 1: Write the failing tray wiring test**

```go
package launcher

import "testing"

func TestNewMenuModelUsesExpectedLabels(t *testing.T) {
	menu := NewMenuModel()

	if menu.OpenLabel != "開啟 Lynno" {
		t.Fatalf("OpenLabel = %q", menu.OpenLabel)
	}

	if menu.BackofficeLabel != "開啟後台" {
		t.Fatalf("BackofficeLabel = %q", menu.BackofficeLabel)
	}

	if menu.ExitLabel != "結束" {
		t.Fatalf("ExitLabel = %q", menu.ExitLabel)
	}
}
```

**Step 2: Run test to verify it fails**

Run: `go test ./internal/launcher -run TestNewMenuModelUsesExpectedLabels -count=1`
Expected: FAIL with `undefined: NewMenuModel`

**Step 3: Write minimal tray/menu implementation**

```go
package launcher

import "github.com/getlantern/systray"

type MenuModel struct {
	OpenLabel       string
	BackofficeLabel string
	ExitLabel       string
}

func NewMenuModel() MenuModel {
	return MenuModel{
		OpenLabel:       "開啟 Lynno",
		BackofficeLabel: "開啟後台",
		ExitLabel:       "結束",
	}
}

func RunTray(appName string, openAdmin func() error, openBackoffice func() error, stop func() error) error {
	model := NewMenuModel()
	ready := make(chan struct{})

	go systray.Run(func() {
		openItem := systray.AddMenuItem(model.OpenLabel, model.OpenLabel)
		backofficeItem := systray.AddMenuItem(model.BackofficeLabel, model.BackofficeLabel)
		exitItem := systray.AddMenuItem(model.ExitLabel, model.ExitLabel)
		systray.SetTooltip(appName)
		close(ready)

		go func() {
			for {
				select {
				case <-openItem.ClickedCh:
					_ = openAdmin()
				case <-backofficeItem.ClickedCh:
					_ = openBackoffice()
				case <-exitItem.ClickedCh:
					_ = stop()
					systray.Quit()
					return
				}
			}
		}()
	}, func() {})

	<-ready
	return nil
}
```

**Step 4: Wire main.go**

```go
package main

import (
	"context"
	"log"

	"yuweiwei.ouo/pocketbase/internal/config"
	"yuweiwei.ouo/pocketbase/internal/launcher"
	"yuweiwei.ouo/pocketbase/internal/server"
)

func main() {
	cfg := config.Default()
	ctrl := server.NewPocketBaseController(cfg)

	app := launcher.App{
		AdminURL: cfg.AdminURL,
		AcquireSingleInstance: func() (launcher.ReleaseFunc, bool, error) {
			return launcher.AcquireSingleInstance(cfg.MutexName)
		},
		OpenURL: launcher.OpenURL,
		StartServer: func() error {
			return ctrl.Start(context.Background())
		},
		RunTray: func() error {
			return launcher.RunTray(
				cfg.AppName,
				func() error { return launcher.OpenURL(cfg.AdminURL) },
				func() error { return launcher.OpenURL(cfg.BackofficeURL) },
				ctrl.Stop,
			)
		},
		HideConsole: launcher.HideConsoleWindow,
	}

	if err := app.Run(); err != nil {
		_ = launcher.ShowError(cfg.AppName, err.Error())
		log.Fatal(err)
	}
	}
```

**Step 5: Run tests and tidy modules**

Run: `go test ./internal/launcher -count=1 && go mod tidy && go test ./... -count=1`
Expected: PASS

**Step 6: Commit**

```bash
git add cmd/internal/launcher/tray_windows.go cmd/main.go cmd/go.mod cmd/go.sum
git commit -m "feat: wire tray-based PocketBase launcher entrypoint"
```

### Task 5: Retire script-first startup and verify Windows build

**Files:**
- Modify: `啟動.cmd`
- Modify: `makefile`
- Delete: `scripts/launch-pocketbase.ps1`
- Delete: `scripts/launch-pocketbase.vbs`
- Delete: `tests/launch-pocketbase.Tests.ps1`

**Step 1: Write the failing compatibility test**

```go
package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestStartCmdTargetsBuiltLauncher(t *testing.T) {
	root := filepath.Clean("..")
	content, err := os.ReadFile(filepath.Join(root, "啟動.cmd"))
	if err != nil {
		t.Fatalf("ReadFile() error = %v", err)
	}

	if !strings.Contains(string(content), "lynno.exe") {
		t.Fatalf("啟動.cmd does not point to lynno.exe")
	}
}
```

**Step 2: Run test to verify it fails**

Run: `go test . -run TestStartCmdTargetsBuiltLauncher -count=1`
Expected: FAIL because `啟動.cmd` still points to `scripts\launch-pocketbase.vbs`

**Step 3: Write minimal compatibility updates**

```bat
@echo off
setlocal
start "" "%~dp0lynno.exe"
```

```make
package:
	mkdir -p output
	go build -C cmd -o ../output/lynno.exe .
	cp -r pb_public output/
	cp -r pb_data output/
	if [ -f 啟動.cmd ]; then cp 啟動.cmd output/; fi
	zip -r release.zip output/
```

**Step 4: Run repo tests and build**

Run: `go test ./... -count=1`
Expected: PASS

Run: `go build -o "..\lynno.exe" .`
Expected: PASS and create `lynno.exe` in repo root

**Step 5: Manual verification on Windows**

Run:
- Double-click `lynno.exe`
- Double-click `lynno.exe` again
- Use tray menu `開啟 Lynno`
- Use tray menu `開啟後台`
- Use tray menu `結束`

Expected:
- First launch starts PocketBase and opens `http://localhost:8090/`
- Second launch only opens the page, no duplicate server
- Tray menu labels match the old script behavior
- Exit closes the embedded PocketBase listener on `127.0.0.1:8090`

**Step 6: Commit**

```bash
git add 啟動.cmd makefile cmd scripts tests
git commit -m "refactor: replace script launcher with embedded Go executable"
```
