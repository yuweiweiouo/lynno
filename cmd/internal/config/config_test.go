package config

import (
	"testing"
	"time"
)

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

	if cfg.HealthTimeout != 15*time.Second {
		t.Fatalf("HealthTimeout = %v", cfg.HealthTimeout)
	}

	if cfg.HealthPoll != 250*time.Millisecond {
		t.Fatalf("HealthPoll = %v", cfg.HealthPoll)
	}
}
