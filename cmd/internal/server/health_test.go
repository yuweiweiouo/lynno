package server

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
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

	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("WaitForHealthy() error = %v, want deadline exceeded", err)
	}

	if !strings.Contains(err.Error(), "offline") {
		t.Fatalf("WaitForHealthy() error = %v, want root cause", err)
	}
}

func TestWaitForHealthyRejectsNonPositiveInterval(t *testing.T) {
	err := WaitForHealthy(context.Background(), 20*time.Millisecond, 0, func(context.Context) error {
		return nil
	})

	if err == nil {
		t.Fatal("WaitForHealthy() error = nil, want invalid interval")
	}

	if !strings.Contains(err.Error(), "interval") {
		t.Fatalf("WaitForHealthy() error = %v, want interval error", err)
	}
}

func TestWaitForHealthyParentCancelKeepsRootCause(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	called := 0
	err := WaitForHealthy(ctx, time.Second, 5*time.Millisecond, func(context.Context) error {
		called++
		cancel()
		return errors.New("offline")
	})

	if err == nil {
		t.Fatal("WaitForHealthy() error = nil, want cancel")
	}

	if called != 1 {
		t.Fatalf("called = %d, want 1", called)
	}

	if !errors.Is(err, context.Canceled) {
		t.Fatalf("WaitForHealthy() error = %v, want canceled", err)
	}

	if !strings.Contains(err.Error(), "offline") {
		t.Fatalf("WaitForHealthy() error = %v, want root cause", err)
	}
}

func TestNewHTTPHealthChecker(t *testing.T) {
	t.Run("healthy status", func(t *testing.T) {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(http.StatusOK)
		}))
		defer ts.Close()

		check := NewHTTPHealthChecker(ts.Client(), ts.URL)

		if err := check(context.Background()); err != nil {
			t.Fatalf("check() error = %v", err)
		}
	})

	t.Run("unhealthy status", func(t *testing.T) {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(http.StatusServiceUnavailable)
		}))
		defer ts.Close()

		check := NewHTTPHealthChecker(ts.Client(), ts.URL)

		if err := check(context.Background()); err == nil {
			t.Fatal("check() error = nil, want status error")
		}
	})
}
