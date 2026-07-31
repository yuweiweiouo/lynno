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

func TestRunStartsServerOpensAdminAndRunsTrayForFirstInstance(t *testing.T) {
	steps := make([]string, 0, 5)
	released := false
	app := App{
		AdminURL: "http://localhost:8090/",
		AcquireSingleInstance: func() (ReleaseFunc, bool, error) {
			return func() { released = true }, true, nil
		},
		HideConsole: func() error {
			steps = append(steps, "hide")
			return nil
		},
		StartServer: func() error {
			steps = append(steps, "start")
			return nil
		},
		StartUpdater: func() {
			steps = append(steps, "update")
		},
		OpenURL: func(url string) error {
			steps = append(steps, "open:"+url)
			return nil
		},
		RunTray: func() error {
			steps = append(steps, "tray")
			return nil
		},
	}

	if err := app.Run(); err != nil {
		t.Fatalf("Run() error = %v", err)
	}

	want := []string{"hide", "start", "update", "open:http://localhost:8090/", "tray"}
	if len(steps) != len(want) {
		t.Fatalf("steps = %v, want %v", steps, want)
	}

	for i := range want {
		if steps[i] != want[i] {
			t.Fatalf("steps[%d] = %q, want %q; all steps = %v", i, steps[i], want[i], steps)
		}
	}

	if !released {
		t.Fatal("release func was not called")
	}
}

func TestRunShowsErrorWhenStartServerFails(t *testing.T) {
	shownTitle := ""
	shownMessage := ""
	wantErr := "start failed"
	wantTitle := "Lynno"
	app := App{
		ErrorTitle: wantTitle,
		AcquireSingleInstance: func() (ReleaseFunc, bool, error) {
			return func() {}, true, nil
		},
		StartServer: func() error {
			return errString(wantErr)
		},
		ShowError: func(title string, message string) error {
			shownTitle = title
			shownMessage = message
			return nil
		},
	}

	err := app.Run()
	if err == nil {
		t.Fatal("Run() error = nil, want start failure")
	}

	if err.Error() != wantErr {
		t.Fatalf("Run() error = %v, want %q", err, wantErr)
	}

	if shownTitle != wantTitle {
		t.Fatalf("shownTitle = %q, want %q", shownTitle, wantTitle)
	}

	if shownMessage != wantErr {
		t.Fatalf("shownMessage = %q, want %q", shownMessage, wantErr)
	}
}

type errString string

func (e errString) Error() string {
	return string(e)
}
