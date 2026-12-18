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

// Each pool keeps its own key, so a write drops only the sheets it changed.
func (l *cachedPoolSheetLoader) LoadPoolSheets(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetResponse, error) {
	keys := make([]string, 0, len(poolIDs))
	for _, id := range poolIDs {
		keys = append(keys, boutcache.PoolSheetKey(id))
	}

	return cache.FetchMany(ctx, l.cache, keys, boutcache.TTL, func(ctx context.Context, missed []int) ([]PoolSheetResponse, error) {
		missedIDs := make([]uuid.UUID, 0, len(missed))
		for _, i := range missed {
			missedIDs = append(missedIDs, poolIDs[i])
		}

		return l.inner.LoadPoolSheets(ctx, missedIDs)
	})
}
