package config

import "time"

type Config struct {
	AppName           string
	MutexName         string
	HTTPAddr          string
	HealthURL         string
	AdminURL          string
	BackofficeURL     string
	DataDir           string
	UpdateManifestURL string
	UpdateDir         string
	UpdateTimeout     time.Duration
	HealthTimeout     time.Duration
	HealthPoll        time.Duration
}

func Default() Config {
	return Config{
		AppName:           "Lynno",
		MutexName:         `Local\LynnoLauncher8090`,
		HTTPAddr:          "127.0.0.1:8090",
		HealthURL:         "http://127.0.0.1:8090/api/health",
		AdminURL:          "http://localhost:8090/",
		BackofficeURL:     "http://localhost:8090/_/",
		DataDir:           "pb_data",
		UpdateManifestURL: "https://yuweiweiouo.github.io/lynno/latest.json",
		UpdateDir:         "updates",
		UpdateTimeout:     30 * time.Second,
		HealthTimeout:     15 * time.Second,
		HealthPoll:        250 * time.Millisecond,
	}
}
