//go:build windows

package main

import (
	"context"
	"log"

	"yuweiwei.ouo/pocketbase/internal/config"
	"yuweiwei.ouo/pocketbase/internal/launcher"
	"yuweiwei.ouo/pocketbase/internal/server"
	"yuweiwei.ouo/pocketbase/internal/updater"
)

func main() {
	cfg := config.Default()
	ctrl := server.NewPocketBaseController(cfg)

	app := launcher.App{
		ErrorTitle: cfg.AppName,
		AdminURL:   cfg.AdminURL,
		AcquireSingleInstance: func() (launcher.ReleaseFunc, bool, error) {
			return launcher.AcquireSingleInstance(cfg.MutexName)
		},
		OpenURL: launcher.OpenURL,
		StartServer: func() error {
			return ctrl.Start(context.Background())
		},
		StartUpdater: func() {
			go func() {
				ctx, cancel := context.WithTimeout(context.Background(), cfg.UpdateTimeout)
				defer cancel()

				result, err := updater.New(nil, cfg.UpdateManifestURL, cfg.UpdateDir).DownloadAndExtract(ctx)
				if err != nil {
					log.Printf("download update: %v", err)
					return
				}

				if result.Downloaded {
					log.Printf("downloaded update %s to %s", result.Version, result.Directory)
				}
			}()
		},
		RunTray: func() error {
			return launcher.RunTray(
				cfg.AppName,
				func() error { return launcher.OpenURL(cfg.AdminURL) },
				func() error { return launcher.OpenURL(cfg.BackofficeURL) },
				func() error { return ctrl.Stop(context.Background()) },
				func(err error) {
					_ = launcher.ShowError(cfg.AppName, err.Error())
				},
			)
		},
		ShowError:   launcher.ShowError,
		HideConsole: launcher.HideConsoleWindow,
	}

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
