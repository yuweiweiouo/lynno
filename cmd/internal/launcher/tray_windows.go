package launcher

import "github.com/getlantern/systray"

type MenuModel struct {
	OpenLabel       string
	BackofficeLabel string
	ExitLabel       string
}

type trayMenuItem interface {
	Clicked() <-chan struct{}
}

type trayRuntime interface {
	Run(onReady func(), onExit func())
	SetTooltip(string)
	SetIcon([]byte)
	AddMenuItem(title string, tooltip string) trayMenuItem
	Quit()
}

type systrayRuntime struct{}

type systrayMenuItem struct {
	item *systray.MenuItem
}

func (systrayRuntime) Run(onReady func(), onExit func()) {
	systray.Run(onReady, onExit)
}

func (systrayRuntime) SetTooltip(tooltip string) {
	systray.SetTooltip(tooltip)
}

func (systrayRuntime) SetIcon(icon []byte) {
	systray.SetIcon(icon)
}

func (systrayRuntime) AddMenuItem(title string, tooltip string) trayMenuItem {
	return systrayMenuItem{item: systray.AddMenuItem(title, tooltip)}
}

func (systrayRuntime) Quit() {
	systray.Quit()
}

func (i systrayMenuItem) Clicked() <-chan struct{} {
	return i.item.ClickedCh
}

func NewMenuModel() MenuModel {
	return MenuModel{
		OpenLabel:       "開啟 Lynno",
		BackofficeLabel: "開啟後台",
		ExitLabel:       "結束",
	}
}

func RunTray(appName string, openAdmin func() error, openBackoffice func() error, stop func() error, reportError func(error)) error {
	return runTrayWithRuntime(systrayRuntime{}, appName, openAdmin, openBackoffice, stop, reportError)
}

func runTrayWithRuntime(runtime trayRuntime, appName string, openAdmin func() error, openBackoffice func() error, stop func() error, reportError func(error)) error {
	model := NewMenuModel()
	closed := make(chan struct{})

	runtime.Run(func() {
		openItem := runtime.AddMenuItem(model.OpenLabel, model.OpenLabel)
		backofficeItem := runtime.AddMenuItem(model.BackofficeLabel, model.BackofficeLabel)
		exitItem := runtime.AddMenuItem(model.ExitLabel, model.ExitLabel)
		runtime.SetIcon(trayIcon())
		runtime.SetTooltip(appName)

		go func() {
			for {
				select {
				case <-closed:
					return
				case <-openItem.Clicked():
					reportTrayActionError(reportError, openAdmin())
				case <-backofficeItem.Clicked():
					reportTrayActionError(reportError, openBackoffice())
				case <-exitItem.Clicked():
					if err := stop(); err != nil {
						reportTrayActionError(reportError, err)
						continue
					}
					runtime.Quit()
					return
				}
			}
		}()
	}, func() {
		close(closed)
	})

	return nil
}

func reportTrayActionError(reportError func(error), err error) {
	if err != nil && reportError != nil {
		reportError(err)
	}
}
