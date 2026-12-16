package test

import (
	"context"
	"testing"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
	boutcachetest "boutline/internal/features/boutcache/test"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCachedConfirmRepository_WithLockedPoolStage(t *testing.T) {
	t.Parallel()

	stageID, poolID, otherPool, otherStage := uuid.New(), uuid.New(), uuid.New(), uuid.New()
	stageKeys := []string{boutcache.PoolStageBoutsKey(stageID), boutcache.PoolSheetKey(poolID)}
	otherKeys := []string{boutcache.PoolStageBoutsKey(otherStage), boutcache.PoolSheetKey(otherPool)}

	tests := []struct {
		name     string
		known    bool
		fnErr    error
		wantGone bool
	}{
		{name: "success drops the stage and its pools", known: true, wantGone: true},
		{name: "fn failure drops nothing", known: true, fnErr: assert.AnError},
		{name: "missing stage drops nothing"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			var seeded []poolstage.PoolStage
			if tc.known {
				seeded = append(seeded, poolstage.PoolStage{ID: stageID})
			}
			fakeCache := cache.NewFakeCache()
			for _, key := range append(append([]string{}, stageKeys...), otherKeys...) {
				seedKey(t, fakeCache, key)
			}
			lookup := &boutcachetest.FakeContainerLookup{PoolStages: map[uuid.UUID]boutcache.Containers{
				stageID: {PoolStageIDs: []uuid.UUID{stageID}, PoolIDs: []uuid.UUID{poolID}},
			}}
			repo := poolstage.NewCachedConfirmRepository(
				NewFakeConfirmRepository(seeded...), boutcache.NewInvalidator(lookup, fakeCache))

			err := repo.WithLockedPoolStage(t.Context(), stageID,
				func(poolstage.ConfirmRepository, poolstage.PoolStage) error { return tc.fnErr })

			if tc.wantGone {
				require.NoError(t, err)
			} else {
				require.Error(t, err)
			}
			for _, key := range stageKeys {
				assert.Equal(t, !tc.wantGone, fakeCache.Has(key), key)
			}
			for _, key := range otherKeys {
				assert.True(t, fakeCache.Has(key), key)
			}
		})
	}
}

func seedKey(t *testing.T, c cache.Cache, key string) {
	t.Helper()

	entry, err := c.Load(context.Background(), key)
	require.NoError(t, err)
	require.NoError(t, c.Save(context.Background(), key, entry.Gen, []byte("{}"), boutcache.TTL))
}
