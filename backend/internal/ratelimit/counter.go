package ratelimit

import (
	"context"
	"time"
)

// Usage is a key's count in its current window and how long until it resets.
type Usage struct {
	Count   int64
	ResetIn time.Duration
}

// Counter stores the per-key counts. A key's window starts at its first hit.
type Counter interface {
	Hit(ctx context.Context, key string, window time.Duration) (Usage, error)
	Peek(ctx context.Context, key string) (Usage, error)
	Reset(ctx context.Context, key string) error
}
