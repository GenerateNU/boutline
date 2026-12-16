package pool

import (
	"context"
	"time"

	"boutline/internal/features/boutcache"

	"github.com/google/uuid"
)

// cachedPoolRepository drops the cached pool sheets and stage bout lists each pool write changes.
// Reads pass straight through to inner.
type cachedPoolRepository struct {
	inner PoolRepository
	inv   boutcache.Invalidator
}

func NewCachedPoolRepository(inner PoolRepository, inv boutcache.Invalidator) PoolRepository {
	return &cachedPoolRepository{inner: inner, inv: inv}
}

// fn gets the inner tx repo, so its writes drop nothing; the stage drop below covers them.
func (r *cachedPoolRepository) WithLockedPoolStage(
	ctx context.Context,
	poolStageID uuid.UUID,
	fn func(repo PoolRepository, stage LockedPoolStage) error,
) error {
	if err := r.inner.WithLockedPoolStage(ctx, poolStageID, fn); err != nil {
		return err
	}

	r.inv.Drop(ctx, r.inv.OfPoolStages(ctx, poolStageID))

	return nil
}

// Only reachable inside WithLockedPoolStage, whose drop covers it.
func (r *cachedPoolRepository) CreatePoolsWithBouts(ctx context.Context, lineups []PoolLineup) error {
	return r.inner.CreatePoolsWithBouts(ctx, lineups)
}

func (r *cachedPoolRepository) GetPoolByID(ctx context.Context, id uuid.UUID) (*Pool, error) {
	return r.inner.GetPoolByID(ctx, id)
}

func (r *cachedPoolRepository) GetVisiblePoolByID(ctx context.Context, id uuid.UUID) (*Pool, error) {
	return r.inner.GetVisiblePoolByID(ctx, id)
}

func (r *cachedPoolRepository) GetPoolTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error) {
	return r.inner.GetPoolTournamentID(ctx, id)
}

func (r *cachedPoolRepository) ListPoolEntrants(
	ctx context.Context,
	poolStageID uuid.UUID,
	competitorIDs []uuid.UUID,
	exceptPoolID uuid.UUID,
) ([]PoolEntrant, error) {
	return r.inner.ListPoolEntrants(ctx, poolStageID, competitorIDs, exceptPoolID)
}

func (r *cachedPoolRepository) GetPoolBoutSummary(ctx context.Context, poolID uuid.UUID) (PoolBoutSummary, error) {
	return r.inner.GetPoolBoutSummary(ctx, poolID)
}

func (r *cachedPoolRepository) ListPools(ctx context.Context, filter PoolListFilter) ([]Pool, int64, error) {
	return r.inner.ListPools(ctx, filter)
}

func (r *cachedPoolRepository) UpdatePoolByID(ctx context.Context, id uuid.UUID, update PoolUpdate) error {
	if err := r.inner.UpdatePoolByID(ctx, id, update); err != nil {
		return err
	}

	r.inv.Drop(ctx, r.inv.OfPools(ctx, id))

	return nil
}

func (r *cachedPoolRepository) ReplacePoolBouts(ctx context.Context, id uuid.UUID, update PoolUpdate, bouts []PoolBout) error {
	if err := r.inner.ReplacePoolBouts(ctx, id, update, bouts); err != nil {
		return err
	}

	r.inv.Drop(ctx, r.inv.OfPools(ctx, id))

	return nil
}

func (r *cachedPoolRepository) StartPoolByID(ctx context.Context, id uuid.UUID, startedAt time.Time) error {
	if err := r.inner.StartPoolByID(ctx, id, startedAt); err != nil {
		return err
	}

	r.inv.Drop(ctx, r.inv.OfPools(ctx, id))

	return nil
}

func (r *cachedPoolRepository) EndPoolByID(ctx context.Context, id uuid.UUID, completedAt time.Time) error {
	if err := r.inner.EndPoolByID(ctx, id, completedAt); err != nil {
		return err
	}

	r.inv.Drop(ctx, r.inv.OfPools(ctx, id))

	return nil
}

func (r *cachedPoolRepository) CountOpenPoolBouts(ctx context.Context, id uuid.UUID) (int64, error) {
	return r.inner.CountOpenPoolBouts(ctx, id)
}

// Containers are resolved first: the pool row is gone once the delete returns.
func (r *cachedPoolRepository) DeletePoolByID(ctx context.Context, id uuid.UUID) error {
	containers := r.inv.OfPools(ctx, id)

	if err := r.inner.DeletePoolByID(ctx, id); err != nil {
		return err
	}

	r.inv.Drop(ctx, containers)

	return nil
}
