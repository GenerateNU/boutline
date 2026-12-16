package tournamentuser

import (
	"context"

	"boutline/internal/features/boutcache"

	"github.com/google/uuid"
)

// cachedTournamentUserRepository drops the cached pool and tableau reads a
// removed referee was assigned to. Every other method passes through to inner.
type cachedTournamentUserRepository struct {
	inner TournamentUserRepository
	inv   boutcache.Invalidator
}

func NewCachedTournamentUserRepository(inner TournamentUserRepository, inv boutcache.Invalidator) TournamentUserRepository {
	return &cachedTournamentUserRepository{inner: inner, inv: inv}
}

func (r *cachedTournamentUserRepository) CreateTournamentUser(ctx context.Context, membership *TournamentUser) error {
	return r.inner.CreateTournamentUser(ctx, membership)
}

func (r *cachedTournamentUserRepository) GetTournamentUser(
	ctx context.Context,
	tournamentID, userID uuid.UUID,
) (*TournamentUser, error) {
	return r.inner.GetTournamentUser(ctx, tournamentID, userID)
}

func (r *cachedTournamentUserRepository) ListRolesByUser(
	ctx context.Context,
	userID uuid.UUID,
	tournamentIDs []uuid.UUID,
) (map[uuid.UUID]TournamentUserRole, error) {
	return r.inner.ListRolesByUser(ctx, userID, tournamentIDs)
}

func (r *cachedTournamentUserRepository) ListMembersByTournament(
	ctx context.Context,
	tournamentID uuid.UUID,
	filter TournamentUserFilter,
) ([]TournamentMember, int64, error) {
	return r.inner.ListMembersByTournament(ctx, tournamentID, filter)
}

func (r *cachedTournamentUserRepository) UpdateTournamentUserRole(
	ctx context.Context,
	tournamentID, userID uuid.UUID,
	role TournamentUserRole,
) error {
	return r.inner.UpdateTournamentUserRole(ctx, tournamentID, userID, role)
}

func (r *cachedTournamentUserRepository) DeleteTournamentUser(ctx context.Context, tournamentID, userID uuid.UUID) error {
	// The delete clears the assignments the lookup reads, so resolve first.
	affected := r.inv.OfReferee(ctx, tournamentID, userID)

	if err := r.inner.DeleteTournamentUser(ctx, tournamentID, userID); err != nil {
		return err
	}

	r.inv.Drop(ctx, affected)

	return nil
}

func (r *cachedTournamentUserRepository) IsTournamentVisible(ctx context.Context, tournamentID uuid.UUID) (bool, error) {
	return r.inner.IsTournamentVisible(ctx, tournamentID)
}
