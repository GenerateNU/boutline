package test

import (
	"slices"
	"testing"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestInvalidator_DropsResolvedContainers(t *testing.T) {
	t.Parallel()

	boutID, poolID, stageID, deID, userID, tournamentID :=
		uuid.New(), uuid.New(), uuid.New(), uuid.New(), uuid.New(), uuid.New()
	otherPool, otherStage, otherDE := uuid.New(), uuid.New(), uuid.New()

	hit := boutcache.Containers{
		PoolIDs:              []uuid.UUID{poolID},
		PoolStageIDs:         []uuid.UUID{stageID},
		DirectEliminationIDs: []uuid.UUID{deID},
	}
	lookup := &FakeContainerLookup{
		Bouts:      map[uuid.UUID]boutcache.Containers{boutID: hit},
		Pools:      map[uuid.UUID]boutcache.Containers{poolID: {PoolIDs: hit.PoolIDs, PoolStageIDs: hit.PoolStageIDs}},
		PoolStages: map[uuid.UUID]boutcache.Containers{stageID: {PoolIDs: hit.PoolIDs, PoolStageIDs: hit.PoolStageIDs}},
		Referees:   map[uuid.UUID]boutcache.Containers{userID: hit},
	}

	cases := map[string]struct {
		resolve func(boutcache.Invalidator) boutcache.Containers
		gone    []string
	}{
		"bouts": {
			resolve: func(i boutcache.Invalidator) boutcache.Containers { return i.OfBouts(t.Context(), boutID) },
			gone: []string{
				boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID), boutcache.TableauKey(deID),
			},
		},
		"pools": {
			resolve: func(i boutcache.Invalidator) boutcache.Containers { return i.OfPools(t.Context(), poolID) },
			gone:    []string{boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID)},
		},
		"pool stages": {
			resolve: func(i boutcache.Invalidator) boutcache.Containers { return i.OfPoolStages(t.Context(), stageID) },
			gone:    []string{boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID)},
		},
		"referee": {
			resolve: func(i boutcache.Invalidator) boutcache.Containers {
				return i.OfReferee(t.Context(), tournamentID, userID)
			},
			gone: []string{
				boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID), boutcache.TableauKey(deID),
			},
		},
	}

	for name, tc := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			fakeCache := cache.NewFakeCache()
			allKeys := []string{
				boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID), boutcache.TableauKey(deID),
				boutcache.PoolSheetKey(otherPool), boutcache.PoolStageBoutsKey(otherStage), boutcache.TableauKey(otherDE),
			}
			seed(t, fakeCache, allKeys)

			invalidator := boutcache.NewInvalidator(lookup, fakeCache)
			invalidator.Drop(t.Context(), tc.resolve(invalidator))

			for _, key := range allKeys {
				assert.Equal(t, !slices.Contains(tc.gone, key), fakeCache.Has(key), key)
			}
		})
	}
}

func TestInvalidator_LookupErrorDropsNothing(t *testing.T) {
	t.Parallel()

	id := uuid.New()
	key := boutcache.PoolSheetKey(id)
	fakeCache := cache.NewFakeCache()
	seed(t, fakeCache, []string{key})

	invalidator := boutcache.NewInvalidator(&FakeContainerLookup{Err: assert.AnError}, fakeCache)

	for name, resolved := range map[string]boutcache.Containers{
		"bouts":       invalidator.OfBouts(t.Context(), id),
		"pools":       invalidator.OfPools(t.Context(), id),
		"pool stages": invalidator.OfPoolStages(t.Context(), id),
		"referee":     invalidator.OfReferee(t.Context(), id, id),
	} {
		assert.Equal(t, boutcache.Containers{}, resolved, name)
		invalidator.Drop(t.Context(), resolved)
	}

	assert.True(t, fakeCache.Has(key))
}

func TestInvalidator_DropIgnoresCacheErrors(t *testing.T) {
	t.Parallel()

	fakeCache := cache.NewFakeCache()
	fakeCache.Err = assert.AnError
	invalidator := boutcache.NewInvalidator(&FakeContainerLookup{}, fakeCache)

	assert.NotPanics(t, func() {
		invalidator.Drop(t.Context(), boutcache.Containers{PoolIDs: []uuid.UUID{uuid.New()}})
	})
}

func TestContainers_Merge(t *testing.T) {
	t.Parallel()

	a, b, c := uuid.New(), uuid.New(), uuid.New()

	got := boutcache.Containers{PoolIDs: []uuid.UUID{a, b, a}, PoolStageIDs: []uuid.UUID{a}}.
		Merge(boutcache.Containers{PoolIDs: []uuid.UUID{b, c}, DirectEliminationIDs: []uuid.UUID{c}})

	assert.Equal(t, []uuid.UUID{a, b, c}, got.PoolIDs)
	assert.Equal(t, []uuid.UUID{a}, got.PoolStageIDs)
	assert.Equal(t, []uuid.UUID{c}, got.DirectEliminationIDs)
}

func seed(t *testing.T, c *cache.FakeCache, keys []string) {
	t.Helper()

	for _, key := range keys {
		entry, err := c.Load(t.Context(), key)
		require.NoError(t, err)
		require.NoError(t, c.Save(t.Context(), key, entry.Gen, []byte(`1`), boutcache.TTL))
		require.True(t, c.Has(key))
	}
}
