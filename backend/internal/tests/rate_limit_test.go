package tests

import (
	"testing"
	"time"

	"boutline/internal/ratelimit"
	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestRedisCounterAgainstRealRedis(t *testing.T) {
	_, client, _ := testkit.GetDBAndCacheTestApp(t)
	counter := ratelimit.NewRedisCounter(client)
	ctx := t.Context()
	key := "ratelimit:test:" + uuid.NewString()
	t.Cleanup(func() { client.Del(ctx, key) })

	empty, err := counter.Peek(ctx, key)
	require.NoError(t, err)
	assert.Zero(t, empty.Count)

	first, err := counter.Hit(ctx, key, time.Minute)
	require.NoError(t, err)
	assert.Equal(t, int64(1), first.Count)
	assert.InDelta(t, time.Minute, first.ResetIn, float64(time.Second))

	second, err := counter.Hit(ctx, key, time.Hour)
	require.NoError(t, err)
	assert.Equal(t, int64(2), second.Count)
	assert.LessOrEqual(t, second.ResetIn, time.Minute, "a later hit keeps the window the first one opened")

	peeked, err := counter.Peek(ctx, key)
	require.NoError(t, err)
	assert.Equal(t, int64(2), peeked.Count)
	assert.Positive(t, peeked.ResetIn)

	require.NoError(t, counter.Reset(ctx, key))
	cleared, err := counter.Peek(ctx, key)
	require.NoError(t, err)
	assert.Zero(t, cleared.Count)
}
