package test

import (
	"context"
	"errors"
	"testing"

	"boutline/internal/cache"
	"boutline/internal/features/boutcache"
	boutcachetest "boutline/internal/features/boutcache/test"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// fakeMembershipRepo deletes a membership from memory, or fails with err.
type fakeMembershipRepo struct {
	members map[uuid.UUID]bool // by user id
	err     error
}

func (f *fakeMembershipRepo) CreateTournamentUser(context.Context, *tournamentuser.TournamentUser) error {
	return nil
}

func (f *fakeMembershipRepo) GetTournamentUser(context.Context, uuid.UUID, uuid.UUID) (*tournamentuser.TournamentUser, error) {
	return nil, nil
}

func (f *fakeMembershipRepo) ListRolesByUser(
	context.Context, uuid.UUID, []uuid.UUID,
) (map[uuid.UUID]tournamentuser.TournamentUserRole, error) {
	return nil, nil
}

func (f *fakeMembershipRepo) ListMembersByTournament(
	context.Context, uuid.UUID, tournamentuser.TournamentUserFilter,
) ([]tournamentuser.TournamentMember, int64, error) {
	return nil, 0, nil
}

func (f *fakeMembershipRepo) UpdateTournamentUserRole(
	context.Context, uuid.UUID, uuid.UUID, tournamentuser.TournamentUserRole,
) error {
	return nil
}

func (f *fakeMembershipRepo) DeleteTournamentUser(_ context.Context, _, userID uuid.UUID) error {
	if f.err != nil {
		return f.err
	}

	delete(f.members, userID)

	return nil
}

func (f *fakeMembershipRepo) IsTournamentVisible(context.Context, uuid.UUID) (bool, error) {
	return true, nil
}

// membershipBoundLookup finds containers only while the membership still exists,
// like the real lookup, which reads the assignments the delete clears.
type membershipBoundLookup struct {
	boutcachetest.FakeContainerLookup
	repo *fakeMembershipRepo
}

func (l *membershipBoundLookup) ListRefereeContainers(
	ctx context.Context, tournamentID, userID uuid.UUID,
) (boutcache.Containers, error) {
	if !l.repo.members[userID] {
		return boutcache.Containers{}, nil
	}

	return l.FakeContainerLookup.ListRefereeContainers(ctx, tournamentID, userID)
}

func seedKey(t *testing.T, c *cache.FakeCache, key string) {
	t.Helper()

	entry, err := c.Load(context.Background(), key)
	require.NoError(t, err)
	require.NoError(t, c.Save(context.Background(), key, entry.Gen, []byte(`{}`), boutcache.TTL))
}

func TestCachedDeleteTournamentUser(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name        string
		deleteErr   error
		wantDropped bool
	}{
		{name: "success drops the referee's containers", wantDropped: true},
		{name: "failure drops nothing", deleteErr: errors.New("boom")},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			tournamentID, userID := uuid.New(), uuid.New()
			poolID, stageID, deID := uuid.New(), uuid.New(), uuid.New()
			repo := &fakeMembershipRepo{members: map[uuid.UUID]bool{userID: true}, err: tt.deleteErr}
			lookup := &membershipBoundLookup{repo: repo}
			lookup.Referees = map[uuid.UUID]boutcache.Containers{userID: {
				PoolIDs: []uuid.UUID{poolID}, PoolStageIDs: []uuid.UUID{stageID}, DirectEliminationIDs: []uuid.UUID{deID},
			}}
			fake := cache.NewFakeCache()
			keys := []string{boutcache.PoolSheetKey(poolID), boutcache.PoolStageBoutsKey(stageID), boutcache.TableauKey(deID)}
			for _, key := range keys {
				seedKey(t, fake, key)
			}

			cached := tournamentuser.NewCachedTournamentUserRepository(repo, boutcache.NewInvalidator(lookup, fake))
			err := cached.DeleteTournamentUser(context.Background(), tournamentID, userID)

			if tt.deleteErr != nil {
				require.ErrorIs(t, err, tt.deleteErr)
			} else {
				require.NoError(t, err)
			}
			for _, key := range keys {
				assert.Equal(t, !tt.wantDropped, fake.Has(key), key)
			}
		})
	}
}
