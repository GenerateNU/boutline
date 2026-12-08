package test

import (
	"context"
	"errors"
	"testing"
	"time"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
	boutcachetest "boutline/internal/features/boutcache/test"
	"boutline/internal/features/pool"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// stubPoolRepository answers every method with Err; the embedded nil interface is never reached.
type stubPoolRepository struct {
	pool.PoolRepository
	Err error
}

func (s *stubPoolRepository) WithLockedPoolStage(
	_ context.Context,
	_ uuid.UUID,
	fn func(repo pool.PoolRepository, stage pool.LockedPoolStage) error,
) error {
	if s.Err != nil {
		return s.Err
	}

	return fn(s, pool.LockedPoolStage{})
}

func (s *stubPoolRepository) UpdatePoolByID(context.Context, uuid.UUID, pool.PoolUpdate) error {
	return s.Err
}

func (s *stubPoolRepository) ReplacePoolBouts(context.Context, uuid.UUID, pool.PoolUpdate, []pool.PoolBout) error {
	return s.Err
}

func (s *stubPoolRepository) StartPoolByID(context.Context, uuid.UUID, time.Time) error {
	return s.Err
}

func (s *stubPoolRepository) EndPoolByID(context.Context, uuid.UUID, time.Time) error {
	return s.Err
}

func (s *stubPoolRepository) DeletePoolByID(context.Context, uuid.UUID) error {
	return s.Err
}

func (s *stubPoolRepository) CountOpenPoolBouts(context.Context, uuid.UUID) (int64, error) {
	return 0, s.Err
}

func (s *stubPoolRepository) GetPoolTournamentID(context.Context, uuid.UUID) (uuid.UUID, error) {
	return uuid.Nil, s.Err
}

func seedCache(t *testing.T, c *cache.FakeCache, key string) {
	t.Helper()

	entry, err := c.Load(t.Context(), key)
	require.NoError(t, err)
	require.NoError(t, c.Save(t.Context(), key, entry.Gen, []byte("{}"), time.Minute))
}

func TestCachedPoolRepository_Writes(t *testing.T) {
	t.Parallel()

	poolID := uuid.New()
	stageID := uuid.New()
	sheetKey := boutcache.PoolSheetKey(poolID)
	stageKey := boutcache.PoolStageBoutsKey(stageID)

	writes := []struct {
		name string
		call func(ctx context.Context, repo pool.PoolRepository) error
	}{
		{"WithLockedPoolStage", func(ctx context.Context, repo pool.PoolRepository) error {
			return repo.WithLockedPoolStage(ctx, stageID, func(pool.PoolRepository, pool.LockedPoolStage) error { return nil })
		}},
		{"UpdatePoolByID", func(ctx context.Context, repo pool.PoolRepository) error {
			return repo.UpdatePoolByID(ctx, poolID, pool.PoolUpdate{})
		}},
		{"ReplacePoolBouts", func(ctx context.Context, repo pool.PoolRepository) error {
			return repo.ReplacePoolBouts(ctx, poolID, pool.PoolUpdate{}, nil)
		}},
		{"StartPoolByID", func(ctx context.Context, repo pool.PoolRepository) error {
			return repo.StartPoolByID(ctx, poolID, time.Now())
		}},
		{"EndPoolByID", func(ctx context.Context, repo pool.PoolRepository) error {
			return repo.EndPoolByID(ctx, poolID, time.Now())
		}},
		{"DeletePoolByID", func(ctx context.Context, repo pool.PoolRepository) error {
			return repo.DeletePoolByID(ctx, poolID)
		}},
	}

	for _, write := range writes {
		for _, failed := range []bool{false, true} {
			name := write.name + " drops its keys"
			if failed {
				name = write.name + " failed drops nothing"
			}

			t.Run(name, func(t *testing.T) {
				t.Parallel()

				fakeCache := cache.NewFakeCache()
				ctx := t.Context()
				for _, key := range []string{sheetKey, stageKey} {
					seedCache(t, fakeCache, key)
				}

				lookup := &boutcachetest.FakeContainerLookup{
					Pools: map[uuid.UUID]boutcache.Containers{
						poolID: {PoolIDs: []uuid.UUID{poolID}, PoolStageIDs: []uuid.UUID{stageID}},
					},
					PoolStages: map[uuid.UUID]boutcache.Containers{
						stageID: {PoolIDs: []uuid.UUID{poolID}, PoolStageIDs: []uuid.UUID{stageID}},
					},
				}
				inner := &stubPoolRepository{}
				if failed {
					inner.Err = errors.New("write failed")
				}
				repo := pool.NewCachedPoolRepository(inner, boutcache.NewInvalidator(lookup, fakeCache))

				err := write.call(ctx, repo)

				if failed {
					require.Error(t, err)
					assert.True(t, fakeCache.Has(sheetKey))
					assert.True(t, fakeCache.Has(stageKey))

					return
				}

				require.NoError(t, err)
				assert.False(t, fakeCache.Has(sheetKey))
				assert.False(t, fakeCache.Has(stageKey))
			})
		}
	}
}

func TestCachedPoolRepository_ReadsDropNothing(t *testing.T) {
	t.Parallel()

	poolID := uuid.New()
	key := boutcache.PoolSheetKey(poolID)
	fakeCache := cache.NewFakeCache()
	seedCache(t, fakeCache, key)

	lookup := &boutcachetest.FakeContainerLookup{
		Pools: map[uuid.UUID]boutcache.Containers{poolID: {PoolIDs: []uuid.UUID{poolID}}},
	}
	repo := pool.NewCachedPoolRepository(&stubPoolRepository{}, boutcache.NewInvalidator(lookup, fakeCache))

	_, err := repo.CountOpenPoolBouts(t.Context(), poolID)
	require.NoError(t, err)
	_, err = repo.GetPoolTournamentID(t.Context(), poolID)
	require.NoError(t, err)

	assert.True(t, fakeCache.Has(key))
}
