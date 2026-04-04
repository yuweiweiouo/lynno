package launcher

import (
	"bytes"
	"encoding/binary"
	"errors"
	"testing"
	"time"
)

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

func TestRunTrayWaitsForQuitBeforeReturning(t *testing.T) {
	runtime := newFakeTrayRuntime()
	returned := make(chan error, 1)

	go func() {
		returned <- runTrayWithRuntime(runtime, "Lynno", func() error { return nil }, func() error { return nil }, func() error { return nil }, nil)
	}()

	runtime.waitUntilReady(t)

	select {
	case err := <-returned:
		t.Fatalf("runTrayWithRuntime() returned early: %v", err)
	case <-time.After(20 * time.Millisecond):
	}

	runtime.clickExit()

	select {
	case err := <-returned:
		if err != nil {
			t.Fatalf("runTrayWithRuntime() error = %v", err)
		}
	case <-time.After(100 * time.Millisecond):
		t.Fatal("runTrayWithRuntime() did not return after quit")
	}
}

func TestRunTraySetsIcon(t *testing.T) {
	runtime := newFakeTrayRuntime()
	returned := make(chan error, 1)

	go func() {
		returned <- runTrayWithRuntime(runtime, "Lynno", func() error { return nil }, func() error { return nil }, func() error { return nil }, nil)
	}()

	runtime.waitUntilReady(t)

	if len(runtime.icon) == 0 {
		t.Fatal("icon bytes were not set")
	}

	if !bytes.Equal(runtime.icon, trayIcon()) {
		t.Fatal("runtime icon does not match trayIcon bytes")
	}

	runtime.clickExit()
	<-returned
}

func TestTrayIconIsValidSingleImageICO(t *testing.T) {
	icon := trayIcon()
	if len(icon) < 22 {
		t.Fatalf("icon length = %d, want at least 22", len(icon))
	}

	if binary.LittleEndian.Uint16(icon[0:2]) != 0 {
		t.Fatalf("reserved = %d, want 0", binary.LittleEndian.Uint16(icon[0:2]))
	}

	if binary.LittleEndian.Uint16(icon[2:4]) != 1 {
		t.Fatalf("type = %d, want 1", binary.LittleEndian.Uint16(icon[2:4]))
	}

	if binary.LittleEndian.Uint16(icon[4:6]) != 1 {
		t.Fatalf("count = %d, want 1", binary.LittleEndian.Uint16(icon[4:6]))
	}

	imageSize := binary.LittleEndian.Uint32(icon[14:18])
	imageOffset := binary.LittleEndian.Uint32(icon[18:22])
	if int(imageOffset) >= len(icon) {
		t.Fatalf("imageOffset = %d, icon length = %d", imageOffset, len(icon))
	}

	if int(imageOffset+imageSize) != len(icon) {
		t.Fatalf("imageOffset + imageSize = %d, want %d", imageOffset+imageSize, len(icon))
	}

	if !bytes.Equal(icon[imageOffset:imageOffset+8], []byte{0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n'}) {
		t.Fatal("icon payload is not PNG-backed ICO data")
	}
}

func TestRunTrayExitActionQuitsOnlyAfterSuccessfulStop(t *testing.T) {
	runtime := newFakeTrayRuntime()
	returned := make(chan error, 1)
	reported := make(chan error, 2)
	stopCalls := 0

	go func() {
		returned <- runTrayWithRuntime(runtime, "Lynno", func() error { return nil }, func() error { return nil }, func() error {
			stopCalls++
			if stopCalls == 1 {
				return errors.New("stop failed")
			}
			return nil
		}, func(err error) {
			reported <- err
		})
	}()

	runtime.waitUntilReady(t)
	runtime.clickExit()

	select {
	case err := <-reported:
		if err == nil || err.Error() != "stop failed" {
			t.Fatalf("reported error = %v, want stop failed", err)
		}
	case <-time.After(100 * time.Millisecond):
		t.Fatal("stop error was not reported")
	}

	if runtime.quitCalls != 0 {
		t.Fatalf("quitCalls = %d, want 0", runtime.quitCalls)
	}

	select {
	case err := <-returned:
		t.Fatalf("runTrayWithRuntime() returned early: %v", err)
	case <-time.After(20 * time.Millisecond):
	}

	runtime.clickExit()

	select {
	case err := <-returned:
		if err != nil {
			t.Fatalf("runTrayWithRuntime() error = %v", err)
		}
	case <-time.After(100 * time.Millisecond):
		t.Fatal("runTrayWithRuntime() did not return after successful exit")
	}

	if runtime.quitCalls != 1 {
		t.Fatalf("quitCalls = %d, want 1", runtime.quitCalls)
	}
}

func TestRunTrayReportsActionErrors(t *testing.T) {
	runtime := newFakeTrayRuntime()
	returned := make(chan error, 1)
	reported := make(chan error, 2)

	go func() {
		returned <- runTrayWithRuntime(runtime, "Lynno", func() error {
			return errors.New("open admin failed")
		}, func() error {
			return errors.New("open backoffice failed")
		}, func() error {
			return nil
		}, func(err error) {
			reported <- err
		})
	}()

	runtime.waitUntilReady(t)
	runtime.clickOpen()
	runtime.clickBackoffice()

	want := map[string]bool{
		"open admin failed":      true,
		"open backoffice failed": true,
	}

	for range want {
		select {
		case err := <-reported:
			if err == nil {
				t.Fatal("reported error = nil")
			}
			if !want[err.Error()] {
				t.Fatalf("reported error = %v, want one of %v", err, want)
			}
			delete(want, err.Error())
		case <-time.After(100 * time.Millisecond):
			t.Fatalf("missing reported errors: %v", want)
		}
	}

	select {
	case err := <-returned:
		t.Fatalf("runTrayWithRuntime() returned early: %v", err)
	case <-time.After(20 * time.Millisecond):
	}

	runtime.clickExit()

	select {
	case err := <-returned:
		if err != nil {
			t.Fatalf("runTrayWithRuntime() error = %v", err)
		}
	case <-time.After(100 * time.Millisecond):
		t.Fatal("runTrayWithRuntime() did not return after exit")
	}
}

type fakeTrayRuntime struct {
	openItem       *fakeTrayMenuItem
	backofficeItem *fakeTrayMenuItem
	exitItem       *fakeTrayMenuItem
	icon           []byte
	ready          chan struct{}
	quit           chan struct{}
	quitCalls      int
}

func newFakeTrayRuntime() *fakeTrayRuntime {
	return &fakeTrayRuntime{
		ready: make(chan struct{}),
		quit:  make(chan struct{}),
	}
}

func (r *fakeTrayRuntime) Run(onReady func(), onExit func()) {
	onReady()
	close(r.ready)
	<-r.quit
	onExit()
}

func (r *fakeTrayRuntime) SetTooltip(string) {}

func (r *fakeTrayRuntime) SetIcon(icon []byte) {
	r.icon = append([]byte(nil), icon...)
}

func (r *fakeTrayRuntime) AddMenuItem(title string, _ string) trayMenuItem {
	item := &fakeTrayMenuItem{clicked: make(chan struct{}, 1)}
	switch title {
	case "開啟 Lynno":
		r.openItem = item
	case "開啟後台":
		r.backofficeItem = item
	case "結束":
		r.exitItem = item
	}
	return item
}

func (r *fakeTrayRuntime) Quit() {
	r.quitCalls++
	select {
	case <-r.quit:
	default:
		close(r.quit)
	}
}

func (r *fakeTrayRuntime) waitUntilReady(t *testing.T) {
	t.Helper()
	select {
	case <-r.ready:
	case <-time.After(100 * time.Millisecond):
		t.Fatal("tray runtime was not ready")
	}
}

func (r *fakeTrayRuntime) clickOpen() {
	r.openItem.clicked <- struct{}{}
}

func (r *fakeTrayRuntime) clickBackoffice() {
	r.backofficeItem.clicked <- struct{}{}
}

func (r *fakeTrayRuntime) clickExit() {
	r.exitItem.clicked <- struct{}{}
}

type fakeTrayMenuItem struct {
	clicked chan struct{}
}

func (i *fakeTrayMenuItem) Clicked() <-chan struct{} {
	return i.clicked
}
