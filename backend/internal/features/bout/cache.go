package bout

import (
	"context"
	"time"

	"boutline/internal/features/boutcache"
	"boutline/internal/features/directelimination"

	"github.com/google/uuid"
)

// cachedBoutRepository drops the cached pool sheets, pool stage bouts and tableaus
// that a bout write changes. Reads, the clock and the referee mode pass straight through.
type cachedBoutRepository struct {
	inner BoutRepository
	inv   boutcache.Invalidator
}

func NewCachedBoutRepository(inner BoutRepository, inv boutcache.Invalidator) BoutRepository {
	return &cachedBoutRepository{inner: inner, inv: inv}
}

func (r *cachedBoutRepository) dropBouts(ctx context.Context, ids ...uuid.UUID) {
	r.inv.Drop(ctx, r.inv.OfBouts(ctx, ids...))
}

func (r *cachedBoutRepository) CreateBout(ctx context.Context, bout *Bout) error {
	if err := r.inner.CreateBout(ctx, bout); err != nil {
		return err
	}

	r.dropBouts(ctx, bout.ID)

	return nil
}

func (r *cachedBoutRepository) GetBoutByID(ctx context.Context, id uuid.UUID) (*Bout, error) {
	return r.inner.GetBoutByID(ctx, id)
}

func (r *cachedBoutRepository) GetVisibleBoutByID(ctx context.Context, id uuid.UUID) (*Bout, error) {
	return r.inner.GetVisibleBoutByID(ctx, id)
}

func (r *cachedBoutRepository) ListBouts(ctx context.Context, filter BoutListFilter) ([]Bout, int64, error) {
	return r.inner.ListBouts(ctx, filter)
}

func (r *cachedBoutRepository) UpdateBoutByID(ctx context.Context, id uuid.UUID, update BoutUpdate) error {
	if err := r.inner.UpdateBoutByID(ctx, id, update); err != nil {
		return err
	}

	r.dropBouts(ctx, id)

	return nil
}

func (r *cachedBoutRepository) ClaimBoutByID(ctx context.Context, id, refereeID uuid.UUID) error {
	if err := r.inner.ClaimBoutByID(ctx, id, refereeID); err != nil {
		return err
	}

	r.dropBouts(ctx, id)

	return nil
}

func (r *cachedBoutRepository) TransitionBoutByID(ctx context.Context, id uuid.UUID, transition BoutTransition) error {
	if err := r.inner.TransitionBoutByID(ctx, id, transition); err != nil {
		return err
	}

	r.dropBouts(ctx, id)

	return nil
}

func (r *cachedBoutRepository) EndBoutByID(
	ctx context.Context,
	id uuid.UUID,
	completedAt time.Time,
	advance directelimination.AdvanceFunc,
) error {
	if err := r.inner.EndBoutByID(ctx, id, completedAt, advance); err != nil {
		return err
	}

	r.dropBouts(ctx, id)

	return nil
}

// The clock and referee mode are not part of any cached read.
func (r *cachedBoutRepository) SaveBoutClockByID(ctx context.Context, id uuid.UUID, clock BoutClock) error {
	return r.inner.SaveBoutClockByID(ctx, id, clock)
}

func (r *cachedBoutRepository) SetRefereeModeByID(ctx context.Context, id uuid.UUID, mode RefereeMode) error {
	return r.inner.SetRefereeModeByID(ctx, id, mode)
}

func (r *cachedBoutRepository) DeleteBoutByID(ctx context.Context, id uuid.UUID) error {
	// The row is gone after the delete, so find its containers first.
	containers := r.inv.OfBouts(ctx, id)

	if err := r.inner.DeleteBoutByID(ctx, id); err != nil {
		return err
	}

	r.inv.Drop(ctx, containers)

	return nil
}

func (r *cachedBoutRepository) ListCompetitorBouts(ctx context.Context, competitorID uuid.UUID) ([]CompetitorBoutRow, error) {
	return r.inner.ListCompetitorBouts(ctx, competitorID)
}

func (r *cachedBoutRepository) MoveReferee(
	ctx context.Context, tournamentID, refereeID uuid.UUID, from *RefereePlace, to RefereePlace,
) error {
	if err := r.inner.MoveReferee(ctx, tournamentID, refereeID, from, to); err != nil {
		return err
	}

	places := []RefereePlace{to}
	if from != nil {
		places = append(places, *from)
	}

	var boutIDs, poolIDs []uuid.UUID
	for _, place := range places {
		if place.BoutID != nil {
			boutIDs = append(boutIDs, *place.BoutID)
		}
		if place.PoolID != uuid.Nil {
			poolIDs = append(poolIDs, place.PoolID)
		}
	}

	r.inv.Drop(ctx, r.inv.OfBouts(ctx, boutIDs...).Merge(r.inv.OfPools(ctx, poolIDs...)))

	return nil
}
