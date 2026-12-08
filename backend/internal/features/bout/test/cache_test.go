package test

import (
	"context"
	"testing"
	"time"

	"boutline/internal/cache"
	"boutline/internal/features/bout"
	"boutline/internal/features/boutcache"
	boutcachetest "boutline/internal/features/boutcache/test"
	"boutline/internal/features/directelimination"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCachedBoutRepository_Writes(t *testing.T) {
	t.Parallel()

	tournamentID, refereeID := uuid.New(), uuid.New()
	poolID, stageID, deID := uuid.New(), uuid.New(), uuid.New()
	fromBoutID, toPoolID := uuid.New(), uuid.New()
	inPool := boutcache.Containers{PoolIDs: []uuid.UUID{poolID}, PoolStageIDs: []uuid.UUID{stageID}}
	inTableau := boutcache.Containers{DirectEliminationIDs: []uuid.UUID{deID}}
	toPool := boutcache.Containers{PoolIDs: []uuid.UUID{toPoolID}}

	sheetKey, stageKey, tableauKey := boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID), boutcache.TableauKey(deID)
	toSheetKey := boutcache.PoolSheetKey(toPoolID)

	seeded := func(status bout.BoutStatus) bout.Bout {
		b := seededBout(status, tournamentID)
		b.PoolID = &poolID
		return b
	}
	noAdvance := func(context.Context, directelimination.AdvanceRepository, *directelimination.TableauPlacement, time.Time) error {
		return nil
	}
	fill := func(c *cache.FakeCache, keys ...string) {
		for _, key := range keys {
			_, err := cache.Fetch(t.Context(), c, key, time.Minute, func(context.Context) (string, error) {
				return "cached", nil
			})
			require.NoError(t, err)
		}
	}

	tests := []struct {
		name     string
		status   bout.BoutStatus
		lookup   func(id uuid.UUID) *boutcachetest.FakeContainerLookup
		write    func(repo bout.BoutRepository, id uuid.UUID) error
		dropped  []string
		retained []string
	}{
		{
			name:   "update drops the bout's containers",
			status: bout.BoutStatusUpcoming,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inPool.Merge(inTableau)}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.UpdateBoutByID(t.Context(), id, bout.BoutUpdate{PointsToWin: ptr(5)})
			},
			dropped: []string{sheetKey, stageKey, tableauKey},
		},
		{
			name:   "claim drops the bout's containers",
			status: bout.BoutStatusUpcoming,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inPool}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.ClaimBoutByID(t.Context(), id, TestRefereeID)
			},
			dropped:  []string{sheetKey, stageKey},
			retained: []string{tableauKey},
		},
		{
			name:   "transition drops the bout's containers",
			status: bout.BoutStatusUpcoming,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inPool}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.TransitionBoutByID(t.Context(), id, bout.BoutTransition{
					To: bout.BoutStatusActive, From: []bout.BoutStatus{bout.BoutStatusUpcoming},
				})
			},
			dropped: []string{sheetKey, stageKey},
		},
		{
			name:   "end drops the bout's containers",
			status: bout.BoutStatusActive,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inTableau}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.EndBoutByID(t.Context(), id, time.Now(), noAdvance)
			},
			dropped:  []string{tableauKey},
			retained: []string{sheetKey},
		},
		{
			name:   "delete drops the containers resolved before the row is gone",
			status: bout.BoutStatusUpcoming,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inPool}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.DeleteBoutByID(t.Context(), id)
			},
			dropped: []string{sheetKey, stageKey},
		},
		{
			name:   "move referee drops both bouts' and both pools' containers",
			status: bout.BoutStatusUpcoming,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{
					Bouts: map[uuid.UUID]boutcache.Containers{id: inPool},
					Pools: map[uuid.UUID]boutcache.Containers{toPoolID: toPool},
				}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.MoveReferee(t.Context(), tournamentID, refereeID,
					&bout.RefereePlace{PoolID: uuid.Nil, BoutID: ptr(fromBoutID)}, bout.RefereePlace{PoolID: toPoolID, BoutID: &id})
			},
			dropped: []string{sheetKey, stageKey, toSheetKey},
		},
		{
			name:   "saving the clock drops nothing",
			status: bout.BoutStatusActive,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inPool}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.SaveBoutClockByID(t.Context(), id, bout.BoutClock{ElapsedMs: 1000, RecordedAt: time.Now()})
			},
			retained: []string{sheetKey, stageKey},
		},
		{
			name:   "choosing the referee mode drops nothing",
			status: bout.BoutStatusUpcoming,
			lookup: func(id uuid.UUID) *boutcachetest.FakeContainerLookup {
				return &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{id: inPool}}
			},
			write: func(repo bout.BoutRepository, id uuid.UUID) error {
				return repo.SetRefereeModeByID(t.Context(), id, bout.RefereeModeTimed)
			},
			retained: []string{sheetKey, stageKey},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seeded(tt.status)
			inner := NewFakeBoutRepository(stored)
			fakeCache := cache.NewFakeCache()
			repo := bout.NewCachedBoutRepository(inner, boutcache.NewInvalidator(tt.lookup(stored.ID), fakeCache))
			fill(fakeCache, sheetKey, stageKey, tableauKey, toSheetKey)

			require.NoError(t, tt.write(repo, stored.ID))

			for _, key := range tt.dropped {
				assert.False(t, fakeCache.Has(key), "%s should be dropped", key)
			}
			for _, key := range tt.retained {
				assert.True(t, fakeCache.Has(key), "%s should stay cached", key)
			}
		})
	}
}

// registeringRepo records the created bout's containers once the insert has assigned its id.
type registeringRepo struct {
	*FakeBoutRepository
	lookup     *boutcachetest.FakeContainerLookup
	containers boutcache.Containers
}

func (r *registeringRepo) CreateBout(ctx context.Context, created *bout.Bout) error {
	if err := r.FakeBoutRepository.CreateBout(ctx, created); err != nil {
		return err
	}
	r.lookup.Bouts[created.ID] = r.containers

	return nil
}

func TestCachedBoutRepository_CreateDropsAfterInsert(t *testing.T) {
	t.Parallel()

	poolID := uuid.New()
	fakeCache := cache.NewFakeCache()
	lookup := &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{}}
	inner := &registeringRepo{
		FakeBoutRepository: NewFakeBoutRepository(),
		lookup:             lookup,
		containers:         boutcache.Containers{PoolIDs: []uuid.UUID{poolID}},
	}
	repo := bout.NewCachedBoutRepository(inner, boutcache.NewInvalidator(lookup, fakeCache))

	_, err := cache.Fetch(t.Context(), fakeCache, boutcache.PoolSheetKey(poolID), time.Minute,
		func(context.Context) (string, error) { return "cached", nil })
	require.NoError(t, err)

	created := seededBout(bout.BoutStatusUpcoming, uuid.New())
	require.NoError(t, repo.CreateBout(t.Context(), &created))

	assert.False(t, fakeCache.Has(boutcache.PoolSheetKey(poolID)))
}

func TestCachedBoutRepository_FailedWriteDropsNothing(t *testing.T) {
	t.Parallel()

	poolID := uuid.New()
	stored := seededBout(bout.BoutStatusActive, uuid.New())
	inner := NewFakeBoutRepository(stored)
	inner.Err = assert.AnError
	fakeCache := cache.NewFakeCache()
	lookup := &boutcachetest.FakeContainerLookup{Bouts: map[uuid.UUID]boutcache.Containers{
		stored.ID: {PoolIDs: []uuid.UUID{poolID}},
	}}
	repo := bout.NewCachedBoutRepository(inner, boutcache.NewInvalidator(lookup, fakeCache))

	_, err := cache.Fetch(t.Context(), fakeCache, boutcache.PoolSheetKey(poolID), time.Minute,
		func(context.Context) (string, error) { return "cached", nil })
	require.NoError(t, err)

	require.ErrorIs(t, repo.UpdateBoutByID(t.Context(), stored.ID, bout.BoutUpdate{}), assert.AnError)
	require.ErrorIs(t, repo.DeleteBoutByID(t.Context(), stored.ID), assert.AnError)
	require.ErrorIs(t, repo.TransitionBoutByID(t.Context(), stored.ID, bout.BoutTransition{}), assert.AnError)

	assert.True(t, fakeCache.Has(boutcache.PoolSheetKey(poolID)))
}
