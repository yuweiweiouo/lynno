package server

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"
)

type HealthChecker func(context.Context) error

func WaitForHealthy(ctx context.Context, timeout time.Duration, interval time.Duration, check HealthChecker) error {
	if interval <= 0 {
		return fmt.Errorf("wait for healthy: interval must be positive")
	}

	deadlineCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	var lastErr error

	for {
		if err := check(deadlineCtx); err == nil {
			return nil
		} else {
			lastErr = err
		}

		select {
		case <-deadlineCtx.Done():
			if lastErr != nil {
				return fmt.Errorf("wait for healthy: %w", errors.Join(deadlineCtx.Err(), lastErr))
			}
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
