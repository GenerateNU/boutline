package test

import (
	"context"
	"testing"

	"boutline/internal/cache"
	"boutline/internal/features/bout"
	"boutline/internal/features/boutcache"
	"boutline/internal/features/scoring"
	"boutline/internal/features/tableau"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// stubLoader returns a body naming how many times it has loaded, and runs
// beforeReturn once its read is done, like a write landing mid-read.
type stubLoader struct {
	calls        int
	err          error
	beforeReturn func()
}

func (s *stubLoader) LoadTableau(context.Context, tableau.TableauRow) (tableau.TableauBody, error) {
	s.calls++
	if s.err != nil {
		return tableau.TableauBody{}, s.err
	}
	body := tableau.TableauBody{Rounds: []tableau.RoundResponse{{Size: s.calls, Bouts: []tableau.TableauBoutResponse{}}}}
	if s.beforeReturn != nil {
		s.beforeReturn()
	}

	return body, nil
}

func (s *stubLoader) LoadTableaus(ctx context.Context, drawn []tableau.TableauRow) ([]tableau.TableauBody, error) {
	bodies := make([]tableau.TableauBody, len(drawn))
	for i, row := range drawn {
		body, err := s.LoadTableau(ctx, row)
		if err != nil {
			return nil, err
		}
		bodies[i] = body
	}

	return bodies, nil
}

func TestCachedTableauLoader(t *testing.T) {
	t.Parallel()

	fx := newFixture(2)
	drawn := fx.repo.Tableaus[fx.eventID]
	key := boutcache.TableauKey(drawn.ID)

	t.Run("a hit serves the cached body without loading again", func(t *testing.T) {
		t.Parallel()

		inner, fakeCache := &stubLoader{}, cache.NewFakeCache()
		loader := tableau.NewCachedTableauLoader(inner, fakeCache)

		first, err := loader.LoadTableau(t.Context(), drawn)
		require.NoError(t, err)
		second, err := loader.LoadTableau(t.Context(), drawn)
		require.NoError(t, err)

		assert.Equal(t, 1, inner.calls)
		assert.Equal(t, first, second)
		assert.True(t, fakeCache.Has(key))
	})

	t.Run("a cache error falls through to the inner loader", func(t *testing.T) {
		t.Parallel()

		inner, fakeCache := &stubLoader{}, cache.NewFakeCache()
		fakeCache.Err = assert.AnError

		got, err := tableau.NewCachedTableauLoader(inner, fakeCache).LoadTableau(t.Context(), drawn)

		require.NoError(t, err)
		assert.Len(t, got.Rounds, 1)
	})

	t.Run("a load error is returned and not cached", func(t *testing.T) {
		t.Parallel()

		inner, fakeCache := &stubLoader{err: assert.AnError}, cache.NewFakeCache()

		_, err := tableau.NewCachedTableauLoader(inner, fakeCache).LoadTableau(t.Context(), drawn)

		require.ErrorIs(t, err, assert.AnError)
		assert.False(t, fakeCache.Has(key))
	})

	t.Run("a drop landing mid-load is not overwritten by the fill", func(t *testing.T) {
		t.Parallel()

		inner, fakeCache := &stubLoader{}, cache.NewFakeCache()
		inner.beforeReturn = func() {
			_, err := fakeCache.Drop(t.Context(), key)
			require.NoError(t, err)
		}
		loader := tableau.NewCachedTableauLoader(inner, fakeCache)

		_, err := loader.LoadTableau(t.Context(), drawn)
		require.NoError(t, err)
		assert.False(t, fakeCache.Has(key))

		inner.beforeReturn = nil
		_, err = loader.LoadTableau(t.Context(), drawn)
		require.NoError(t, err)
		assert.True(t, fakeCache.Has(key))
	})

	t.Run("a cached body round-trips equal to the loaded one", func(t *testing.T) {
		t.Parallel()

		ended := boutRow(2, 1, bout.BoutStatusEnded)
		full := newFixture(2, ended)
		full.repo.Scorings = []scoring.Scoring{
			{BoutID: ended.ID, CompetitorID: ended.TopID, Points: 15},
			{BoutID: ended.ID, CompetitorID: ended.BottomID, Points: 9},
		}
		fullDrawn := full.repo.Tableaus[full.eventID]
		loader := tableau.NewCachedTableauLoader(tableau.NewTableauLoader(full.repo), cache.NewFakeCache())

		loaded, err := loader.LoadTableau(t.Context(), fullDrawn)
		require.NoError(t, err)
		cached, err := loader.LoadTableau(t.Context(), fullDrawn)
		require.NoError(t, err)

		require.NotNil(t, loaded.Rounds[0].Bouts[0].WinnerID)
		assert.Equal(t, loaded, cached)
	})

	t.Run("a batch loads only the misses and matches single loads", func(t *testing.T) {
		t.Parallel()

		other := newFixture(2).repo.Tableaus
		var second tableau.TableauRow
		for _, row := range other {
			second = row
		}
		inner, fakeCache := &stubLoader{}, cache.NewFakeCache()
		loader := tableau.NewCachedTableauLoader(inner, fakeCache)

		warmed, err := loader.LoadTableau(t.Context(), drawn)
		require.NoError(t, err)

		got, err := loader.LoadTableaus(t.Context(), []tableau.TableauRow{drawn, second})
		require.NoError(t, err)

		require.Len(t, got, 2)
		assert.Equal(t, warmed, got[0])
		assert.Equal(t, 2, inner.calls)
		assert.True(t, fakeCache.Has(boutcache.TableauKey(second.ID)))
	})
}
