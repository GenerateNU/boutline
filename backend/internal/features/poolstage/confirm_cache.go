package poolstage

import (
	"context"

	"boutline/internal/features/boutcache"

	"github.com/google/uuid"
)

type cachedConfirmRepository struct {
	inner       ConfirmRepository
	invalidator boutcache.Invalidator
}

func NewCachedConfirmRepository(inner ConfirmRepository, inv boutcache.Invalidator) ConfirmRepository {
	return &cachedConfirmRepository{inner: inner, invalidator: inv}
}

func (r *cachedConfirmRepository) GetPoolStageTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error) {
	return r.inner.GetPoolStageTournamentID(ctx, id)
}

// The stamp inside fn rewrites pool start and end times, which the cached pool sheets show.
func (r *cachedConfirmRepository) WithLockedPoolStage(
	ctx context.Context,
	id uuid.UUID,
	fn func(repo ConfirmRepository, stage PoolStage) error,
) error {
	if err := r.inner.WithLockedPoolStage(ctx, id, fn); err != nil {
		return err
	}

	r.invalidator.Drop(ctx, r.invalidator.OfPoolStages(ctx, id))

	return nil
}

func (r *cachedConfirmRepository) GetPoolStageBoutSummary(ctx context.Context, id uuid.UUID) (PoolStageBoutSummary, error) {
	return r.inner.GetPoolStageBoutSummary(ctx, id)
}

// Only reachable inside WithLockedPoolStage, which drops after commit.
func (r *cachedConfirmRepository) StampPoolsFromBouts(ctx context.Context, id uuid.UUID) error {
	return r.inner.StampPoolsFromBouts(ctx, id)
}

// Stage status isn't part of any cached read.
func (r *cachedConfirmRepository) EndPoolStageFromPools(ctx context.Context, id uuid.UUID) error {
	return r.inner.EndPoolStageFromPools(ctx, id)
}

func (r *cachedConfirmRepository) GetPoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error) {
	return r.inner.GetPoolStageByID(ctx, id)
}
