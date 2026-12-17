package ratelimit

import (
	"context"
	"log/slog"
	"math"
	"net/http"
	"strconv"
	"time"

	"github.com/danielgtaylor/huma/v2"
)

const tooManyRequestsDetail = "too many attempts, try again later"

// Guard applies rules over a Counter. It fails open: when the counter can't be
// reached the request goes through, the same way an outage never signs anyone
// out, and the failure is logged.
type Guard struct {
	counter Counter
}

// NewGuard with a nil counter allows everything, for apps built without Redis.
func NewGuard(counter Counter) *Guard {
	return &Guard{counter: counter}
}

// Take counts one request against key and refuses it once the count passes
// the rule's limit.
func (g *Guard) Take(ctx context.Context, key string, rule Rule) error {
	if g.counter == nil || rule.off() {
		return nil
	}

	usage, err := g.counter.Hit(ctx, key, rule.Window)
	if err != nil {
		slog.Error("rate limit hit", "err", err)
		return nil
	}
	if usage.Count > int64(rule.Limit) {
		return tooManyRequests(usage.ResetIn)
	}

	return nil
}

// Check refuses a request once key has already reached the rule's limit,
// without counting this one; Record counts the ones that should.
func (g *Guard) Check(ctx context.Context, key string, rule Rule) error {
	if g.counter == nil || rule.off() {
		return nil
	}

	usage, err := g.counter.Peek(ctx, key)
	if err != nil {
		slog.Error("rate limit peek", "err", err)
		return nil
	}
	if usage.Count >= int64(rule.Limit) {
		return tooManyRequests(usage.ResetIn)
	}

	return nil
}

func (g *Guard) Record(ctx context.Context, key string, rule Rule) {
	if g.counter == nil || rule.off() {
		return
	}

	if _, err := g.counter.Hit(ctx, key, rule.Window); err != nil {
		slog.Error("rate limit record", "err", err)
	}
}

func (g *Guard) Reset(ctx context.Context, key string) {
	if g.counter == nil {
		return
	}

	if err := g.counter.Reset(ctx, key); err != nil {
		slog.Error("rate limit reset", "err", err)
	}
}

func tooManyRequests(resetIn time.Duration) error {
	seconds := max(1, int(math.Ceil(resetIn.Seconds())))
	return huma.ErrorWithHeaders(
		huma.Error429TooManyRequests(tooManyRequestsDetail),
		http.Header{"Retry-After": {strconv.Itoa(seconds)}},
	)
}
