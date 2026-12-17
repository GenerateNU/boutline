package tableau

import (
	"context"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
)

type cachedTableauLoader struct {
	inner TableauLoader
	cache cache.Cache
}

func NewCachedTableauLoader(inner TableauLoader, c cache.Cache) TableauLoader {
	return &cachedTableauLoader{inner: inner, cache: c}
}

func (l *cachedTableauLoader) LoadTableau(ctx context.Context, drawn TableauRow) (TableauBody, error) {
	return cache.Fetch(ctx, l.cache, boutcache.TableauKey(drawn.ID), boutcache.TTL,
		func(ctx context.Context) (TableauBody, error) {
			return l.inner.LoadTableau(ctx, drawn)
		})
}

// LoadTableaus reads every key in one cache round trip and loads only the misses.
func (l *cachedTableauLoader) LoadTableaus(ctx context.Context, drawn []TableauRow) ([]TableauBody, error) {
	keys := make([]string, len(drawn))
	for i, row := range drawn {
		keys[i] = boutcache.TableauKey(row.ID)
	}

	return cache.FetchMany(ctx, l.cache, keys, boutcache.TTL, func(ctx context.Context, missed []int) ([]TableauBody, error) {
		rows := make([]TableauRow, len(missed))
		for i, index := range missed {
			rows[i] = drawn[index]
		}
		return l.inner.LoadTableaus(ctx, rows)
	})
}
