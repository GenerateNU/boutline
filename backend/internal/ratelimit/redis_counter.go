package ratelimit

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

// hitScript increments and sets the expiry in one step, so a crash between the
// two can't leave a counter that never resets. The PTTL check also repairs a
// key that somehow lost its expiry.
var hitScript = redis.NewScript(`
local count = redis.call('INCR', KEYS[1])
if redis.call('PTTL', KEYS[1]) < 0 then
	redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
return {count, redis.call('PTTL', KEYS[1])}
`)

type redisCounter struct {
	client *redis.Client
}

func NewRedisCounter(client *redis.Client) Counter {
	return &redisCounter{client: client}
}

func (c *redisCounter) Hit(ctx context.Context, key string, window time.Duration) (Usage, error) {
	result, err := hitScript.Run(ctx, c.client, []string{key}, window.Milliseconds()).Int64Slice()
	if err != nil {
		return Usage{}, fmt.Errorf("hit rate limit key %s: %w", key, err)
	}

	return Usage{Count: result[0], ResetIn: time.Duration(result[1]) * time.Millisecond}, nil
}

func (c *redisCounter) Peek(ctx context.Context, key string) (Usage, error) {
	pipe := c.client.Pipeline()
	count := pipe.Get(ctx, key)
	ttl := pipe.PTTL(ctx, key)
	if _, err := pipe.Exec(ctx); err != nil && !errors.Is(err, redis.Nil) {
		return Usage{}, fmt.Errorf("peek rate limit key %s: %w", key, err)
	}

	n, err := count.Int64()
	if errors.Is(err, redis.Nil) {
		return Usage{}, nil
	}
	if err != nil {
		return Usage{}, fmt.Errorf("parse rate limit key %s: %w", key, err)
	}

	return Usage{Count: n, ResetIn: ttl.Val()}, nil
}

func (c *redisCounter) Reset(ctx context.Context, key string) error {
	if err := c.client.Del(ctx, key).Err(); err != nil {
		return fmt.Errorf("reset rate limit key %s: %w", key, err)
	}

	return nil
}

// NewRedisGuard counts in Redis, or allows everything when client is nil, as in
// the shared test app, which has no Redis.
func NewRedisGuard(client *redis.Client) *Guard {
	if client == nil {
		return NewGuard(nil)
	}

	return NewGuard(NewRedisCounter(client))
}
