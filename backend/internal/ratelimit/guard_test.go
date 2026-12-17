package ratelimit_test

import (
	"errors"
	"net/http"
	"testing"
	"time"

	"boutline/internal/ratelimit"
	"boutline/internal/ratelimit/ratelimittest"

	"github.com/danielgtaylor/huma/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// statusAndRetryAfter reads what a client would receive from a guard refusal.
func statusAndRetryAfter(t *testing.T, err error) (int, string) {
	t.Helper()

	var status huma.StatusError
	require.ErrorAs(t, err, &status)
	var withHeaders huma.HeadersError
	require.ErrorAs(t, err, &withHeaders)

	return status.GetStatus(), withHeaders.GetHeaders().Get("Retry-After")
}

func TestGuardTake(t *testing.T) {
	t.Parallel()

	rule := ratelimit.Rule{Limit: 2, Window: 90 * time.Second}

	tests := []struct {
		name       string
		rule       ratelimit.Rule
		counterErr error
		nilCounter bool
		takes      int
		wantRefuse bool
	}{
		{name: "allows up to the limit", rule: rule, takes: 2},
		{name: "refuses past the limit", rule: rule, takes: 3, wantRefuse: true},
		{name: "a zero limit allows everything", rule: ratelimit.Rule{Window: time.Minute}, takes: 10},
		{name: "fails open when the counter is down", rule: rule, counterErr: errors.New("redis down"), takes: 10},
		{name: "a guard without a counter allows everything", rule: rule, nilCounter: true, takes: 10},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			counter := ratelimittest.NewCounter()
			counter.Err = tt.counterErr
			guard := ratelimit.NewGuard(counter)
			if tt.nilCounter {
				guard = ratelimit.NewGuard(nil)
			}

			var err error
			for range tt.takes {
				err = guard.Take(t.Context(), "key", tt.rule)
			}

			if !tt.wantRefuse {
				assert.NoError(t, err)
				return
			}
			status, retryAfter := statusAndRetryAfter(t, err)
			assert.Equal(t, http.StatusTooManyRequests, status)
			assert.Equal(t, "90", retryAfter)
		})
	}
}

func TestGuardCheckRecordReset(t *testing.T) {
	t.Parallel()

	rule := ratelimit.Rule{Limit: 2, Window: time.Minute}
	counter := ratelimittest.NewCounter()
	guard := ratelimit.NewGuard(counter)
	ctx := t.Context()

	require.NoError(t, guard.Check(ctx, "key", rule), "checking counts nothing")
	require.NoError(t, guard.Check(ctx, "key", rule))
	assert.Zero(t, counter.Count("key"))

	guard.Record(ctx, "key", rule)
	require.NoError(t, guard.Check(ctx, "key", rule), "one below the limit still passes")
	guard.Record(ctx, "key", rule)

	status, retryAfter := statusAndRetryAfter(t, guard.Check(ctx, "key", rule))
	assert.Equal(t, http.StatusTooManyRequests, status)
	assert.Equal(t, "60", retryAfter)

	guard.Reset(ctx, "key")
	assert.NoError(t, guard.Check(ctx, "key", rule))
}
