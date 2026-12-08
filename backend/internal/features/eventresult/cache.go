package eventresult

import (
	"context"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/pool"

	"github.com/google/uuid"
)

// cachedEventResultRepository caches ListPoolStageBouts, the bout rows live pool
// stage results are ranked from. Writes elsewhere drop the key via boutcache.
type cachedEventResultRepository struct {
	inner EventResultRepository
	cache cache.Cache
}

func NewCachedEventResultRepository(inner EventResultRepository, c cache.Cache) EventResultRepository {
	return &cachedEventResultRepository{inner: inner, cache: c}
}

func (r *cachedEventResultRepository) ListPoolStageBouts(ctx context.Context, poolStageID uuid.UUID) ([]pool.PoolSheetBoutRow, error) {
	return cache.Fetch(ctx, r.cache, boutcache.PoolStageBoutsKey(poolStageID), boutcache.TTL,
		func(ctx context.Context) ([]pool.PoolSheetBoutRow, error) {
			return r.inner.ListPoolStageBouts(ctx, poolStageID)
		})
}

func (r *cachedEventResultRepository) GetLatestPoolStage(ctx context.Context, eventID uuid.UUID) (*EventResultPoolStageRow, error) {
	return r.inner.GetLatestPoolStage(ctx, eventID)
}

func (r *cachedEventResultRepository) GetLatestDirectElimination(ctx context.Context, eventID uuid.UUID) (*EventResultDirectEliminationRow, error) {
	return r.inner.GetLatestDirectElimination(ctx, eventID)
}

func (r *cachedEventResultRepository) ListPoolStageResultFencers(ctx context.Context, poolStageID uuid.UUID) ([]PoolStageResultFencer, error) {
	return r.inner.ListPoolStageResultFencers(ctx, poolStageID)
}

func (r *cachedEventResultRepository) ListPoolStageCompetitorIDsMatching(ctx context.Context, poolStageID uuid.UUID, term string) ([]uuid.UUID, error) {
	return r.inner.ListPoolStageCompetitorIDsMatching(ctx, poolStageID, term)
}

func (r *cachedEventResultRepository) ListDirectEliminationEntrants(ctx context.Context, directEliminationID uuid.UUID) ([]directelimination.DirectEliminationEntrant, error) {
	return r.inner.ListDirectEliminationEntrants(ctx, directEliminationID)
}

func (r *cachedEventResultRepository) ListDirectEliminationBouts(ctx context.Context, directEliminationID uuid.UUID) ([]directelimination.DirectEliminationBoutScore, error) {
	return r.inner.ListDirectEliminationBouts(ctx, directEliminationID)
}

func (r *cachedEventResultRepository) ListEventResultCompetitors(ctx context.Context, ids []uuid.UUID) ([]EventResultCompetitor, error) {
	return r.inner.ListEventResultCompetitors(ctx, ids)
}
