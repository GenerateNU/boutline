package test

import (
	"context"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
)

var _ tournamentuser.AccessLookup = (*FakeAccessLookup)(nil)

// FakeAccessLookup serves the role and visibility checks, so every feature's
// tests seed staff and hidden tournaments the same way.
type FakeAccessLookup struct {
	Memberships []tournamentuser.TournamentUser
	Err         error
	// Hidden holds the tournaments the caller may not read.
	Hidden map[uuid.UUID]bool
}

func NewFakeAccessLookup(seed ...tournamentuser.TournamentUser) *FakeAccessLookup {
	return &FakeAccessLookup{Memberships: seed}
}

func (f *FakeAccessLookup) GetTournamentUser(
	_ context.Context,
	tournamentID, userID uuid.UUID,
) (*tournamentuser.TournamentUser, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	for _, member := range f.Memberships {
		if member.TournamentID == tournamentID && member.UserID == userID {
			return &member, nil
		}
	}

	return nil, fmt.Errorf("select tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
}

func (f *FakeAccessLookup) IsTournamentVisible(_ context.Context, tournamentID uuid.UUID) (bool, error) {
	if f.Err != nil {
		return false, f.Err
	}

	return !f.Hidden[tournamentID], nil
}
