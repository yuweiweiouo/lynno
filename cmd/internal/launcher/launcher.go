package launcher

import "fmt"

type ReleaseFunc func()

type App struct {
	ErrorTitle            string
	AdminURL              string
	AcquireSingleInstance func() (ReleaseFunc, bool, error)
	OpenURL               func(string) error
	StartServer           func() error
	StartUpdater          func()
	RunTray               func() error
	ShowError             func(string, string) error
	HideConsole           func() error
}

func (a App) Run() error {
	release, acquired, err := a.AcquireSingleInstance()
	if err != nil {
		return a.reportError(fmt.Errorf("acquire single instance: %w", err))
	}

	if !acquired {
		if err := a.OpenURL(a.AdminURL); err != nil {
			return a.reportError(err)
		}
		return nil
	}

	if release != nil {
		defer release()
	}

	if a.HideConsole != nil {
		_ = a.HideConsole()
	}

	if a.StartServer != nil {
		if err := a.StartServer(); err != nil {
			return a.reportError(err)
		}
	}

	if a.StartUpdater != nil {
		a.StartUpdater()
	}

	if a.OpenURL != nil {
		if err := a.OpenURL(a.AdminURL); err != nil {
			return a.reportError(err)
		}
	}

	if a.RunTray != nil {
		if err := a.RunTray(); err != nil {
			return a.reportError(err)
		}
	}

	return nil
}

func (a App) reportError(err error) error {
	if err != nil && a.ShowError != nil {
		_ = a.ShowError(a.ErrorTitle, err.Error())
	}

	return err
}
