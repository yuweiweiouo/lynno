//go:build !windows

package main

import (
	"log"

	"yuweiwei.ouo/pocketbase/internal/config"
	"yuweiwei.ouo/pocketbase/internal/server"
)

func main() {
	app := server.NewPocketBaseApp(config.Default())
	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}
