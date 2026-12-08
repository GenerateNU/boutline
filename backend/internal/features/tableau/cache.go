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
