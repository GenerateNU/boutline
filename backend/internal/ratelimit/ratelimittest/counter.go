// Package ratelimittest holds an in-memory ratelimit.Counter for tests.
package ratelimittest

import (
	"context"
	"sync"
	"time"

	"boutline/internal/ratelimit"
)

// Counter keeps counts in memory. Windows never expire, so a key's ResetIn is
// always its whole window; Err, when set, fails every call.
type Counter struct {
	mu      sync.Mutex
	counts  map[string]int64
	windows map[string]time.Duration
	Err     error
}

func NewCounter() *Counter {
	return &Counter{counts: map[string]int64{}, windows: map[string]time.Duration{}}
}

func (c *Counter) Hit(_ context.Context, key string, window time.Duration) (ratelimit.Usage, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.Err != nil {
		return ratelimit.Usage{}, c.Err
	}
	c.counts[key]++
	c.windows[key] = window

	return ratelimit.Usage{Count: c.counts[key], ResetIn: window}, nil
}

func (c *Counter) Peek(_ context.Context, key string) (ratelimit.Usage, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.Err != nil {
		return ratelimit.Usage{}, c.Err
	}

	return ratelimit.Usage{Count: c.counts[key], ResetIn: c.windows[key]}, nil
}

func (c *Counter) Reset(_ context.Context, key string) error {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.Err != nil {
		return c.Err
	}
	delete(c.counts, key)
	delete(c.windows, key)

	return nil
}

// Count is how many hits key holds.
func (c *Counter) Count(key string) int64 {
	c.mu.Lock()
	defer c.mu.Unlock()

	return c.counts[key]
}
