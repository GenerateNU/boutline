package test

import (
	"context"
	"net/http"
	"testing"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
	"boutline/internal/features/event"
	"boutline/internal/features/eventresult"
	"boutline/internal/features/pool"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCachedEventResultRepository_ListPoolStageBouts(t *testing.T) {
	t.Parallel()

	stageID := uuid.New()
	seeded := []pool.PoolSheetBoutRow{{Status: "ended", Competitor1Score: 5}}
	newRepo := func() *FakeEventResultRepository {
		return &FakeEventResultRepository{PoolBouts: map[uuid.UUID][]pool.PoolSheetBoutRow{stageID: seeded}}
	}

	t.Run("caches a miss and serves the next call from cache", func(t *testing.T) {
		t.Parallel()

		inner := newRepo()
		fakeCache := cache.NewFakeCache()
		repo := eventresult.NewCachedEventResultRepository(inner, fakeCache)

		first, err := repo.ListPoolStageBouts(t.Context(), stageID)
		require.NoError(t, err)
		require.Len(t, first, 1)
		assert.True(t, fakeCache.Has(boutcache.PoolStageBoutsKey(stageID)))

		inner.PoolBouts[stageID] = nil

		second, err := repo.ListPoolStageBouts(t.Context(), stageID)
		require.NoError(t, err)
		assert.Len(t, second, 1)
		assert.Equal(t, 5, second[0].Competitor1Score)
	})

	t.Run("a cache error falls through to the inner repository", func(t *testing.T) {
		t.Parallel()

		fakeCache := cache.NewFakeCache()
		fakeCache.Err = assert.AnError
		repo := eventresult.NewCachedEventResultRepository(newRepo(), fakeCache)

		got, err := repo.ListPoolStageBouts(t.Context(), stageID)
		require.NoError(t, err)
		assert.Len(t, got, 1)
	})

	t.Run("a drop landing mid-load is not overwritten by the stale read", func(t *testing.T) {
		t.Parallel()

		fakeCache := cache.NewFakeCache()
		key := boutcache.PoolStageBoutsKey(stageID)
		inner := &droppingRepository{FakeEventResultRepository: newRepo(), onList: func() {
			_, err := fakeCache.Drop(t.Context(), key)
			require.NoError(t, err)
		}}
		repo := eventresult.NewCachedEventResultRepository(inner, fakeCache)

		got, err := repo.ListPoolStageBouts(t.Context(), stageID)
		require.NoError(t, err)
		assert.Len(t, got, 1)
		assert.False(t, fakeCache.Has(key))
	})
}

func TestCachedPoolStageResults_VisibilityStaysUncached(t *testing.T) {
	t.Parallel()

	fx := newPoolStageFixture().withPoolStage()
	fakeCache := cache.NewFakeCache()
	repo := eventresult.NewCachedEventResultRepository(fx.repo, fakeCache)
	_, api := humatest.New(t)

	// The event is absent from the lookup, so it is not visible.
	events := &FakeEventLookup{Events: map[uuid.UUID]event.Event{}}
	eventresult.RegisterPoolStageResultService(api, eventresult.NewPoolStageResultService(repo, events))

	stageID := fx.repo.PoolStages[fx.eventID].ID
	_, err := repo.ListPoolStageBouts(t.Context(), stageID)
	require.NoError(t, err)
	require.True(t, fakeCache.Has(boutcache.PoolStageBoutsKey(stageID)))

	resp := api.Get(fx.path(""))
	assert.Equal(t, http.StatusNotFound, resp.Code)
}

// droppingRepository runs onList after the inner read, before the cache fill.
type droppingRepository struct {
	*FakeEventResultRepository
	onList func()
}

func (d *droppingRepository) ListPoolStageBouts(ctx context.Context, stageID uuid.UUID) ([]pool.PoolSheetBoutRow, error) {
	rows, err := d.FakeEventResultRepository.ListPoolStageBouts(ctx, stageID)
	d.onList()

	return rows, err
}
