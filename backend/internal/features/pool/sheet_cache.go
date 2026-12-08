package pool

import (
	"context"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"

	"github.com/google/uuid"
)

type cachedPoolSheetLoader struct {
	inner PoolSheetLoader
	cache cache.Cache
}

func NewCachedPoolSheetLoader(inner PoolSheetLoader, c cache.Cache) PoolSheetLoader {
	return &cachedPoolSheetLoader{inner: inner, cache: c}
}

func (l *cachedPoolSheetLoader) LoadPoolSheet(ctx context.Context, poolID uuid.UUID) (PoolSheetResponse, error) {
	return cache.Fetch(ctx, l.cache, boutcache.PoolSheetKey(poolID), boutcache.TTL, func(ctx context.Context) (PoolSheetResponse, error) {
		return l.inner.LoadPoolSheet(ctx, poolID)
	})
}
