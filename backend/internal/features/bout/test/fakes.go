package test

import (
	"context"
	"fmt"
	"slices"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/directelimination"
	directeliminationtest "boutline/internal/features/directelimination/test"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	tournamentusertest "boutline/internal/features/tournamentuser/test"

	"github.com/google/uuid"
)

var _ bout.BoutRepository = (*FakeBoutRepository)(nil)

type FakeBoutRepository struct {
	Bouts map[uuid.UUID]bout.Bout
	// Keyed by competitor; a competitor missing from the map doesn't exist.
	CompetitorBouts map[uuid.UUID][]bout.CompetitorBoutRow
	Err             error // when set, every method fails with it
	// The tableau EndBoutByID advances; nil for a bout outside one.
	Tableau *directeliminationtest.FakeAdvanceRepository
	// The referee of each pool a move touched.
	PoolReferees map[uuid.UUID]uuid.UUID
}

func NewFakeBoutRepository(seed ...bout.Bout) *FakeBoutRepository {
	bouts := make(map[uuid.UUID]bout.Bout, len(seed))
	for _, seeded := range seed {
		bouts[seeded.ID] = seeded
	}

	return &FakeBoutRepository{Bouts: bouts}
}

func (f *FakeBoutRepository) CreateBout(_ context.Context, toCreate *bout.Bout) error {
	if f.Err != nil {
		return f.Err
	}

	toCreate.ID = uuid.New()
	toCreate.CreatedAt = time.Now()
	toCreate.UpdatedAt = toCreate.CreatedAt
	f.Bouts[toCreate.ID] = *toCreate

	return nil
}

func (f *FakeBoutRepository) GetBoutByID(_ context.Context, id uuid.UUID) (*bout.Bout, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Bouts[id]
	if !ok {
		return nil, fmt.Errorf("select bout %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakeBoutRepository) ListBouts(
	_ context.Context,
	filter bout.BoutListFilter,
) ([]bout.Bout, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	matched := make([]bout.Bout, 0, len(f.Bouts))
	for _, candidate := range f.Bouts {
		if filter.TournamentID != nil && candidate.TournamentID != *filter.TournamentID {
			continue
		}
		if filter.PoolID != nil && (candidate.PoolID == nil || *candidate.PoolID != *filter.PoolID) {
			continue
		}
		if len(filter.IDs) > 0 && !slices.Contains(filter.IDs, candidate.ID) {
			continue
		}
		if filter.Status != "" && candidate.Status != filter.Status {
			continue
		}
		matched = append(matched, candidate)
	}

	slices.SortFunc(matched, func(a, b bout.Bout) int {
		return b.CreatedAt.Compare(a.CreatedAt)
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []bout.Bout{}, total, nil
	}

	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}

	return matched, total, nil
}

func (f *FakeBoutRepository) UpdateBoutByID(_ context.Context, id uuid.UUID, update bout.BoutUpdate) error {
	stored, err := f.guard(id, bout.BoutEditableStatuses())
	if err != nil {
		return err
	}

	if update.Location != nil {
		stored.Location = update.Location
	}
	if update.StartTime != nil {
		stored.StartTime = update.StartTime
	}
	if update.RefereeID != nil {
		stored.RefereeID = update.RefereeID
	}
	if update.TimeLimitSeconds != nil {
		stored.TimeLimitSeconds = update.TimeLimitSeconds
	}
	if update.PointsToWin != nil {
		stored.PointsToWin = *update.PointsToWin
	}
	if update.GroupNumber != nil {
		stored.GroupNumber = *update.GroupNumber
	}
	if update.Competitor1ID != nil {
		stored.Competitor1ID = *update.Competitor1ID
	}
	if update.Competitor2ID != nil {
		stored.Competitor2ID = *update.Competitor2ID
	}

	f.save(id, stored)

	return nil
}

func (f *FakeBoutRepository) ClaimBoutByID(_ context.Context, id, refereeID uuid.UUID) error {
	stored, err := f.guard(id, bout.BoutEditableStatuses())
	if err != nil {
		return err
	}

	if stored.RefereeID != nil && *stored.RefereeID != refereeID {
		return fmt.Errorf("claim bout %s: %w", id, errs.ErrConflict)
	}

	stored.RefereeID = &refereeID
	f.save(id, stored)

	return nil
}

func (f *FakeBoutRepository) TransitionBoutByID(
	_ context.Context,
	id uuid.UUID,
	transition bout.BoutTransition,
) error {
	stored, err := f.guard(id, transition.From)
	if err != nil {
		return err
	}

	stored.Status = transition.To
	if transition.StartedAt != nil {
		stored.StartedAt = transition.StartedAt
	}

	f.save(id, stored)

	return nil
}

// EndBoutByID saves the end only when advance succeeds, as the transaction would.
func (f *FakeBoutRepository) EndBoutByID(
	ctx context.Context,
	id uuid.UUID,
	completedAt time.Time,
	advance directelimination.AdvanceFunc,
) error {
	stored, err := f.guard(id, []bout.BoutStatus{bout.BoutStatusActive})
	if err != nil {
		return err
	}

	tableau := f.Tableau
	if tableau == nil {
		tableau = &directeliminationtest.FakeAdvanceRepository{}
	}
	if err := advance(ctx, tableau, tableau.Placement, completedAt); err != nil {
		return err
	}

	stored.Status = bout.BoutStatusEnded
	stored.CompletedAt = &completedAt
	f.save(id, stored)

	return nil
}

func (f *FakeBoutRepository) SetRefereeModeByID(_ context.Context, id uuid.UUID, mode bout.RefereeMode) error {
	stored, err := f.guard(id, bout.BoutRefereeModeStatuses())
	if err != nil {
		return err
	}
	if stored.RefereeMode != nil && *stored.RefereeMode != mode {
		return fmt.Errorf("set referee mode %s: %w", id, errs.ErrConflict)
	}

	stored.RefereeMode = &mode
	f.save(id, stored)

	return nil
}

func (f *FakeBoutRepository) SaveBoutClockByID(_ context.Context, id uuid.UUID, clock bout.BoutClock) error {
	stored, err := f.guard(id, []bout.BoutStatus{bout.BoutStatusActive})
	if err != nil {
		return err
	}
	if stored.ClockRecordedAt != nil && !stored.ClockRecordedAt.Before(clock.RecordedAt) {
		return nil
	}

	stored.ClockElapsedMs, stored.ClockRecordedAt = clock.ElapsedMs, &clock.RecordedAt
	f.save(id, stored)

	return nil
}

func (f *FakeBoutRepository) DeleteBoutByID(_ context.Context, id uuid.UUID) error {
	if _, err := f.guard(id, bout.BoutDeletableStatuses()); err != nil {
		return err
	}

	delete(f.Bouts, id)

	return nil
}

func (f *FakeBoutRepository) guard(id uuid.UUID, allowedStatuses []bout.BoutStatus) (bout.Bout, error) {
	if f.Err != nil {
		return bout.Bout{}, f.Err
	}

	stored, ok := f.Bouts[id]
	if !ok {
		return bout.Bout{}, fmt.Errorf("update bout %s: %w", id, errs.ErrNotFound)
	}

	if len(allowedStatuses) > 0 && !slices.Contains(allowedStatuses, stored.Status) {
		return bout.Bout{}, fmt.Errorf("update bout %s: %w", id, errs.ErrConflict)
	}

	return stored, nil
}

func (f *FakeBoutRepository) save(id uuid.UUID, stored bout.Bout) {
	stored.UpdatedAt = time.Now()
	f.Bouts[id] = stored
}

var _ bout.TournamentLookup = (*FakeTournamentLookup)(nil)

type FakeTournamentLookup struct {
	Tournaments map[uuid.UUID]tournament.Tournament
	Err         error
}

func NewFakeTournamentLookup(seed ...tournament.Tournament) *FakeTournamentLookup {
	tournaments := make(map[uuid.UUID]tournament.Tournament, len(seed))
	for _, seeded := range seed {
		tournaments[seeded.ID] = seeded
	}

	return &FakeTournamentLookup{Tournaments: tournaments}
}

func (f *FakeTournamentLookup) GetTournamentByID(_ context.Context, id uuid.UUID) (*tournament.Tournament, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Tournaments[id]
	if !ok {
		return nil, fmt.Errorf("select tournament %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

var _ bout.PoolLookup = (*FakePoolLookup)(nil)

type FakePoolLookup struct {
	Tournaments map[uuid.UUID]uuid.UUID // pool id to its tournament
	Err         error
}

func NewFakePoolLookup(tournamentsByPool map[uuid.UUID]uuid.UUID) *FakePoolLookup {
	return &FakePoolLookup{Tournaments: tournamentsByPool}
}

func (f *FakePoolLookup) GetPoolTournamentID(_ context.Context, id uuid.UUID) (uuid.UUID, error) {
	if f.Err != nil {
		return uuid.Nil, f.Err
	}

	tournamentID, ok := f.Tournaments[id]
	if !ok {
		return uuid.Nil, fmt.Errorf("select pool %s tournament: %w", id, errs.ErrNotFound)
	}

	return tournamentID, nil
}

var (
	TestAdminID        = uuid.New()
	TestRefereeID      = uuid.New()
	TestOtherRefereeID = uuid.New()
)

// staffOf seeds TestAdminID as admin, and TestRefereeID and TestOtherRefereeID as
// referees, of each tournament.
func staffOf(tournamentIDs ...uuid.UUID) *tournamentusertest.FakeAccessLookup {
	seed := make([]tournamentuser.TournamentUser, 0, 3*len(tournamentIDs))
	for _, id := range tournamentIDs {
		seed = append(seed,
			tournamentuser.TournamentUser{TournamentID: id, UserID: TestAdminID, Role: tournamentuser.TournamentUserRoleAdmin},
			tournamentuser.TournamentUser{TournamentID: id, UserID: TestRefereeID, Role: tournamentuser.TournamentUserRoleReferee},
			tournamentuser.TournamentUser{TournamentID: id, UserID: TestOtherRefereeID, Role: tournamentuser.TournamentUserRoleReferee},
		)
	}

	return tournamentusertest.NewFakeAccessLookup(seed...)
}

func (f *FakeBoutRepository) ListCompetitorBouts(_ context.Context, competitorID uuid.UUID) ([]bout.CompetitorBoutRow, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	rows, ok := f.CompetitorBouts[competitorID]
	if !ok {
		return nil, fmt.Errorf("select competitor %s: %w", competitorID, errs.ErrNotFound)
	}

	return rows, nil
}

// MoveReferee moves the referee between bouts in Bouts, and records whole pools in
// PoolReferees; like the real one, a failed assign changes nothing.
func (f *FakeBoutRepository) MoveReferee(
	_ context.Context, tournamentID, refereeID uuid.UUID, from *bout.RefereePlace, to bout.RefereePlace,
) error {
	if f.Err != nil {
		return f.Err
	}
	if to.BoutID != nil {
		if _, err := f.guard(*to.BoutID, bout.BoutEditableStatuses()); err != nil {
			return err
		}
	}
	if f.PoolReferees == nil {
		f.PoolReferees = map[uuid.UUID]uuid.UUID{}
	}

	if from != nil && from.BoutID == nil && f.PoolReferees[from.PoolID] == refereeID {
		delete(f.PoolReferees, from.PoolID)
	}
	if from != nil && from.BoutID != nil {
		held, ok := f.Bouts[*from.BoutID]
		if ok && held.TournamentID == tournamentID && held.Status == bout.BoutStatusUpcoming &&
			held.RefereeID != nil && *held.RefereeID == refereeID {
			held.RefereeID = nil
			f.save(held.ID, held)
		}
	}

	if to.BoutID == nil {
		f.PoolReferees[to.PoolID] = refereeID
		return nil
	}
	target := f.Bouts[*to.BoutID]
	target.RefereeID = &refereeID
	f.save(target.ID, target)
	return nil
}

func (f *FakeBoutRepository) GetVisibleBoutByID(ctx context.Context, id uuid.UUID) (*bout.Bout, error) {
	return f.GetBoutByID(ctx, id)
}
