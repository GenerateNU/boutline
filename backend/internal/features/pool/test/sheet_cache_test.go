package test

import (
	"context"
	"encoding/json"
	"testing"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
	"boutline/internal/features/pool"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// dropAfterLoad drops the sheet's key once the inner load has its rows,
// standing in for a write that commits mid-read.
type dropAfterLoad struct {
	inner pool.PoolSheetLoader
	cache cache.Cache
}

func (d dropAfterLoad) LoadPoolSheets(ctx context.Context, poolIDs []uuid.UUID) ([]pool.PoolSheetResponse, error) {
	sheets, err := d.inner.LoadPoolSheets(ctx, poolIDs)
	if err != nil {
		return sheets, err
	}
	for _, poolID := range poolIDs {
		if _, err := d.cache.Drop(ctx, boutcache.PoolSheetKey(poolID)); err != nil {
			return sheets, err
		}
	}

	return sheets, nil
}

// loadSheet loads one pool through the loader and returns its sheet.
func loadSheet(t *testing.T, loader pool.PoolSheetLoader, poolID uuid.UUID) (pool.PoolSheetResponse, error) {
	t.Helper()

	sheets, err := loader.LoadPoolSheets(t.Context(), []uuid.UUID{poolID})
	if err != nil {
		return pool.PoolSheetResponse{}, err
	}
	require.Len(t, sheets, 1)

	return sheets[0], nil
}

func TestCachedPoolSheetLoader(t *testing.T) {
	t.Parallel()

	t.Run("a hit serves the cached sheet while the rows have moved on", func(t *testing.T) {
		t.Parallel()

		repo := seededSheetRepository()
		fakeCache := cache.NewFakeCache()
		loader := pool.NewCachedPoolSheetLoader(pool.NewPoolSheetLoader(repo), fakeCache)

		first, err := loadSheet(t, loader, sheetPool1ID)
		require.NoError(t, err)
		assert.True(t, fakeCache.Has(boutcache.PoolSheetKey(sheetPool1ID)))

		repo.Bouts = nil
		second, err := loadSheet(t, loader, sheetPool1ID)
		require.NoError(t, err)
		assert.Equal(t, first, second)
		assert.NotEmpty(t, second.Bouts)
	})

	t.Run("a cache error falls through to the loader", func(t *testing.T) {
		t.Parallel()

		fakeCache := cache.NewFakeCache()
		fakeCache.Err = assert.AnError
		loader := pool.NewCachedPoolSheetLoader(pool.NewPoolSheetLoader(seededSheetRepository()), fakeCache)

		sheet, err := loadSheet(t, loader, sheetPool1ID)
		require.NoError(t, err)
		assert.Equal(t, sheetPool1ID.String(), sheet.ID)
	})

	t.Run("a drop landing mid-load is not cached", func(t *testing.T) {
		t.Parallel()

		repo := seededSheetRepository()
		fakeCache := cache.NewFakeCache()
		loader := pool.NewCachedPoolSheetLoader(dropAfterLoad{inner: pool.NewPoolSheetLoader(repo), cache: fakeCache}, fakeCache)

		_, err := loadSheet(t, loader, sheetPool1ID)
		require.NoError(t, err)
		assert.False(t, fakeCache.Has(boutcache.PoolSheetKey(sheetPool1ID)))
	})

	t.Run("a cached round trip keeps empty slices as arrays", func(t *testing.T) {
		t.Parallel()

		fakeCache := cache.NewFakeCache()
		loader := pool.NewCachedPoolSheetLoader(pool.NewPoolSheetLoader(seededSheetRepository()), fakeCache)

		first, err := loadSheet(t, loader, sheetPool3ID)
		require.NoError(t, err)
		require.Empty(t, first.Fencers)

		entry, err := fakeCache.Load(t.Context(), boutcache.PoolSheetKey(sheetPool3ID))
		require.NoError(t, err)
		require.True(t, entry.Hit)
		assert.Contains(t, string(entry.Raw), `"fencers":[]`)
		assert.Contains(t, string(entry.Raw), `"bouts":[]`)

		second, err := loadSheet(t, loader, sheetPool3ID)
		require.NoError(t, err)
		firstJSON, err := json.Marshal(first)
		require.NoError(t, err)
		secondJSON, err := json.Marshal(second)
		require.NoError(t, err)
		assert.JSONEq(t, string(firstJSON), string(secondJSON))
	})
}

// seedSheet plants a sheet under its pool's key, as an earlier fill would have.
func seedSheet(t *testing.T, c *cache.FakeCache, sheet pool.PoolSheetResponse) {
	t.Helper()

	key := boutcache.PoolSheetKey(uuid.MustParse(sheet.ID))
	entry, err := c.Load(t.Context(), key)
	require.NoError(t, err)
	raw, err := json.Marshal(sheet)
	require.NoError(t, err)
	require.NoError(t, c.Save(t.Context(), key, entry.Gen, raw, boutcache.TTL))
}

func TestPoolSheetServiceWithCache(t *testing.T) {
	t.Parallel()

	t.Run("the list serves each pool from its own key, in list order", func(t *testing.T) {
		t.Parallel()

		repo := seededSheetRepository()
		fakeCache := cache.NewFakeCache()
		service := pool.NewPoolSheetService(repo, pool.NewCachedPoolSheetLoader(pool.NewPoolSheetLoader(repo), fakeCache))
		input := &pool.PoolSheetListInput{EventID: sheetEventID.String()}

		_, err := service.ListPoolSheets(t.Context(), input)
		require.NoError(t, err)

		seedSheet(t, fakeCache, pool.PoolSheetResponse{ID: sheetPool2ID.String(), Number: 99})

		out, err := service.ListPoolSheets(t.Context(), input)
		require.NoError(t, err)
		require.Len(t, out.Body.Data, 3)
		assert.Equal(t, sheetPool1ID.String(), out.Body.Data[0].ID)
		assert.Equal(t, 99, out.Body.Data[1].Number)
		assert.Equal(t, sheetPool3ID.String(), out.Body.Data[2].ID)
	})

	t.Run("an unknown pool is a 404 even when a stale sheet is cached", func(t *testing.T) {
		t.Parallel()

		repo := seededSheetRepository()
		fakeCache := cache.NewFakeCache()
		missing := uuid.New()
		seedSheet(t, fakeCache, pool.PoolSheetResponse{ID: missing.String()})
		service := pool.NewPoolSheetService(repo, pool.NewCachedPoolSheetLoader(pool.NewPoolSheetLoader(repo), fakeCache))

		_, err := service.GetPoolSheetByID(t.Context(), &pool.PoolSheetIDInput{ID: missing.String()})
		code, _ := apiError(t, err)
		assert.Equal(t, 404, code)
	})
}

func TestPoolSheetListReadsOncePerPage(t *testing.T) {
	t.Parallel()

	input := &pool.PoolSheetListInput{EventID: sheetEventID.String()}

	tests := []struct {
		name       string
		seed       []uuid.UUID // pools already cached
		wantReads  int         // pool, fencer and bout queries each
		wantSnaps  int         // list snapshot plus the batch load, if any
		wantNumber []int
	}{
		{name: "a cold page loads every pool in one batch", wantReads: 1, wantSnaps: 2, wantNumber: []int{1, 2, 3}},
		{name: "a partly cached page loads only the misses", seed: []uuid.UUID{sheetPool2ID}, wantReads: 1, wantSnaps: 2, wantNumber: []int{1, 2, 3}},
		{name: "a warm page reads no sheet rows", seed: []uuid.UUID{sheetPool1ID, sheetPool2ID, sheetPool3ID}, wantSnaps: 1, wantNumber: []int{1, 2, 3}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := seededSheetRepository()
			fakeCache := cache.NewFakeCache()
			service := pool.NewPoolSheetService(repo, pool.NewCachedPoolSheetLoader(pool.NewPoolSheetLoader(repo), fakeCache))
			for _, id := range tt.seed {
				seedSheet(t, fakeCache, pool.PoolSheetResponse{ID: id.String(), Number: int(id[len(id)-1])})
			}

			out, err := service.ListPoolSheets(t.Context(), input)
			require.NoError(t, err)

			numbers := make([]int, 0, len(out.Body.Data))
			for _, sheet := range out.Body.Data {
				numbers = append(numbers, sheet.Number)
			}
			assert.Equal(t, tt.wantNumber, numbers)
			assert.Equal(t, tt.wantSnaps, repo.Reads.Snapshots)
			assert.Equal(t, tt.wantReads, repo.Reads.Pools)
			assert.Equal(t, tt.wantReads, repo.Reads.Fencers)
			assert.Equal(t, tt.wantReads, repo.Reads.Bouts)
			for _, id := range []uuid.UUID{sheetPool1ID, sheetPool2ID, sheetPool3ID} {
				assert.True(t, fakeCache.Has(boutcache.PoolSheetKey(id)))
			}
		})
	}
}
