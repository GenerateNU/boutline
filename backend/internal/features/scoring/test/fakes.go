package test

import (
	"cmp"
	"context"
	"fmt"
	"slices"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/event"
	"boutline/internal/features/scoring"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	tournamentusertest "boutline/internal/features/tournamentuser/test"

	"github.com/google/uuid"
)

var (
	_ scoring.ScoringRepository = (*FakeScoringRepository)(nil)
	_ scoring.BoutLookup        = (*FakeBoutLookup)(nil)
)

var (
	TestTournamentID   = uuid.New()
	TestBoutID         = uuid.New()
	TestAdminBoutID    = uuid.New()
	TestUpcomingBoutID = uuid.New()
	TestEndedBoutID    = uuid.New()
	TestEmptyBoutID    = uuid.New()
	TestAdminID        = uuid.New()
	TestRefereeID      = uuid.New()
	TestOutsiderID     = uuid.New()
	TestFencer1ID      = uuid.New()
	TestFencer2ID      = uuid.New()
)

// TestBoutID is TestFencer1ID against TestFencer2ID. Only TestAdminBoutID is
// refereed by TestAdminID; the rest by TestRefereeID. No test seeds scores for
// TestEmptyBoutID.
func NewTestBouts() *FakeBoutLookup {
	return NewFakeBoutLookup(
		bout.Bout{
			ID: TestBoutID, TournamentID: TestTournamentID, RefereeID: &TestRefereeID, Status: bout.BoutStatusActive,
			Competitor1ID: TestFencer1ID, Competitor2ID: TestFencer2ID, PointsToWin: 5,
		},
		bout.Bout{ID: TestAdminBoutID, TournamentID: TestTournamentID, RefereeID: &TestAdminID, Status: bout.BoutStatusActive},
		bout.Bout{ID: TestUpcomingBoutID, TournamentID: TestTournamentID, RefereeID: &TestRefereeID, Status: bout.BoutStatusUpcoming},
		bout.Bout{ID: TestEndedBoutID, TournamentID: TestTournamentID, RefereeID: &TestRefereeID, Status: bout.BoutStatusEnded},
		bout.Bout{ID: TestEmptyBoutID, TournamentID: TestTournamentID, RefereeID: &TestRefereeID, Status: bout.BoutStatusActive},
	)
}

// NewTestMemberships makes TestAdminID an admin and TestRefereeID a referee of TestTournamentID.
func NewTestMemberships() *tournamentusertest.FakeAccessLookup {
	return tournamentusertest.NewFakeAccessLookup(
		tournamentuser.TournamentUser{TournamentID: TestTournamentID, UserID: TestAdminID, Role: tournamentuser.TournamentUserRoleAdmin},
		tournamentuser.TournamentUser{TournamentID: TestTournamentID, UserID: TestRefereeID, Role: tournamentuser.TournamentUserRoleReferee},
	)
}

type FakeBoutLookup struct {
	Bouts map[uuid.UUID]bout.Bout
	Err   error // when set, every lookup fails with it
}

func NewFakeBoutLookup(seed ...bout.Bout) *FakeBoutLookup {
	bouts := make(map[uuid.UUID]bout.Bout, len(seed))
	for _, seeded := range seed {
		bouts[seeded.ID] = seeded
	}

	return &FakeBoutLookup{Bouts: bouts}
}

func (f *FakeBoutLookup) GetBoutByID(_ context.Context, id uuid.UUID) (*bout.Bout, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Bouts[id]
	if !ok {
		return nil, fmt.Errorf("select bout %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

type FakeScoringRepository struct {
	Scores map[int64]scoring.Scoring
	Err    error // when set, every method fails with it
	// Weapons holds each bout's event weapon; a bout without an entry has none.
	Weapons map[uuid.UUID]event.EventWeapon
	// TournamentStatuses holds each bout's tournament status; a bout without an entry is active.
	TournamentStatuses map[uuid.UUID]tournament.TournamentStatus
	// Bouts is where StartOvertime writes, the lookup the service reloads the bout from.
	Bouts  *FakeBoutLookup
	nextID int64

	// BeforeListScoringHistoryReturn, if set, runs after ListScoringHistory
	// has computed its result but before returning it — lets a test simulate
	// a write landing between a read's DB fetch and the cache fill that
	// follows it, without real goroutines touching Scores concurrently.
	BeforeListScoringHistoryReturn func()
}

func NewFakeScoringRepository(seed ...scoring.Scoring) *FakeScoringRepository {
	scores := make(map[int64]scoring.Scoring, len(seed))
	var maxID int64
	for _, seeded := range seed {
		scores[seeded.ID] = seeded
		if seeded.ID > maxID {
			maxID = seeded.ID
		}
	}

	return &FakeScoringRepository{Scores: scores, Weapons: map[uuid.UUID]event.EventWeapon{}, TournamentStatuses: map[uuid.UUID]tournament.TournamentStatus{}, nextID: maxID + 1}
}

func (f *FakeScoringRepository) CreateScoring(_ context.Context, toCreate *scoring.Scoring) error {
	if f.Err != nil {
		return f.Err
	}

	toCreate.ID = f.nextID
	f.nextID++
	toCreate.CreatedAt = time.Now()
	toCreate.UpdatedAt = toCreate.CreatedAt
	f.Scores[toCreate.ID] = *toCreate

	return nil
}

func (f *FakeScoringRepository) GetScoringByID(_ context.Context, id int64) (*scoring.Scoring, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Scores[id]
	if !ok {
		return nil, fmt.Errorf("select scoring %d: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakeScoringRepository) ListScoring(
	_ context.Context,
	filter scoring.ScoringListFilter,
) ([]scoring.Scoring, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	matched := make([]scoring.Scoring, 0, len(f.Scores))
	for _, candidate := range f.Scores {
		if filter.BoutID != nil && candidate.BoutID != *filter.BoutID {
			continue
		}
		if !filter.IncludeRevoked && candidate.RevokedAt != nil {
			continue
		}
		matched = append(matched, candidate)
	}

	slices.SortFunc(matched, func(a, b scoring.Scoring) int {
		if c := b.CreatedAt.Compare(a.CreatedAt); c != 0 {
			return c
		}
		switch {
		case a.ID < b.ID:
			return -1
		case a.ID > b.ID:
			return 1
		}
		return 0
	})

	total := int64(len(matched))
	if filter.Offset > 0 {
		if filter.Offset >= len(matched) {
			return []scoring.Scoring{}, total, nil
		}
		matched = matched[filter.Offset:]
	}
	if filter.Limit > 0 && filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}

	return matched, total, nil
}

func (f *FakeScoringRepository) UpdateScoring(_ context.Context, updated *scoring.Scoring) error {
	if f.Err != nil {
		return f.Err
	}

	stored, ok := f.Scores[updated.ID]
	if !ok {
		return fmt.Errorf("update scoring %d: %w", updated.ID, errs.ErrNotFound)
	}

	if stored.RevokedAt != nil {
		return fmt.Errorf("update scoring %d: %w", updated.ID, errs.ErrConflict)
	}

	stored.Points = updated.Points
	stored.CompetitorID = updated.CompetitorID
	stored.UpdatedAt = time.Now()
	f.Scores[updated.ID] = stored

	return nil
}

func (f *FakeScoringRepository) RevokeScoring(_ context.Context, revoked *scoring.Scoring) error {
	if f.Err != nil {
		return f.Err
	}

	if _, ok := f.Scores[revoked.ID]; !ok {
		return fmt.Errorf("revoke scoring %d: %w", revoked.ID, errs.ErrNotFound)
	}

	now := time.Now()
	if revoked.RevokedAt == nil {
		revoked.RevokedAt = &now
	}

	// Like the SQL: every live row of the pair, or just this one.
	revokedAny := false
	for id, stored := range f.Scores {
		samePair := revoked.PairID != nil && stored.PairID != nil && *stored.PairID == *revoked.PairID
		if (id != revoked.ID && !samePair) || stored.RevokedAt != nil {
			continue
		}
		stored.RevokedAt = revoked.RevokedAt
		stored.RevokedBy = revoked.RevokedBy
		stored.UpdatedAt = now
		f.Scores[id] = stored
		revokedAny = true
	}
	if !revokedAny {
		return fmt.Errorf("revoke scoring %d: %w", revoked.ID, errs.ErrConflict)
	}

	return nil
}

func (f *FakeScoringRepository) CreateDoubleTouch(_ context.Context, pair []scoring.Scoring) error {
	if f.Err != nil {
		return f.Err
	}

	for i := range pair {
		pair[i].ID = f.nextID
		f.nextID++
		pair[i].UpdatedAt = pair[i].CreatedAt
		f.Scores[pair[i].ID] = pair[i]
	}

	return nil
}

func (f *FakeScoringRepository) SumLiveScores(_ context.Context, boutID uuid.UUID) (map[uuid.UUID]int, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	totals := map[uuid.UUID]int{}
	for _, stored := range f.Scores {
		if stored.BoutID == boutID && stored.RevokedAt == nil {
			totals[stored.CompetitorID] += stored.Points
		}
	}

	return totals, nil
}

func (f *FakeScoringRepository) GetBoutWeapon(_ context.Context, boutID uuid.UUID) (*event.EventWeapon, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	weapon, ok := f.Weapons[boutID]
	if !ok {
		return nil, nil
	}

	return &weapon, nil
}

func (f *FakeScoringRepository) GetBoutTournamentStatus(_ context.Context, boutID uuid.UUID) (tournament.TournamentStatus, error) {
	if f.Err != nil {
		return "", f.Err
	}

	status, ok := f.TournamentStatuses[boutID]
	if !ok {
		return tournament.TournamentStatusActive, nil
	}

	return status, nil
}

func (f *FakeScoringRepository) ListScoringHistory(_ context.Context, boutID uuid.UUID) ([]scoring.Scoring, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	scores := []scoring.Scoring{}
	for _, candidate := range f.Scores {
		if candidate.BoutID == boutID {
			scores = append(scores, candidate)
		}
	}
	slices.SortFunc(scores, func(a, b scoring.Scoring) int {
		if c := b.CreatedAt.Compare(a.CreatedAt); c != 0 {
			return c
		}

		return cmp.Compare(b.ID, a.ID)
	})

	if f.BeforeListScoringHistoryReturn != nil {
		f.BeforeListScoringHistoryReturn()
	}

	return scores, nil
}

func (f *FakeBoutLookup) GetVisibleBoutByID(ctx context.Context, id uuid.UUID) (*bout.Bout, error) {
	return f.GetBoutByID(ctx, id)
}

func (f *FakeScoringRepository) GetVisibleScoringByID(ctx context.Context, id int64) (*scoring.Scoring, error) {
	return f.GetScoringByID(ctx, id)
}

func (f *FakeScoringRepository) HasLiveCard(_ context.Context, boutID, competitorID uuid.UUID) (bool, error) {
	if f.Err != nil {
		return false, f.Err
	}

	for _, stored := range f.Scores {
		if stored.BoutID == boutID && stored.RevokedAt == nil &&
			stored.CardedCompetitorID != nil && *stored.CardedCompetitorID == competitorID {
			return true, nil
		}
	}

	return false, nil
}

func (f *FakeScoringRepository) StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error {
	if f.Err != nil {
		return f.Err
	}

	match, ok := f.Bouts.Bouts[boutID]
	if !ok {
		return fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
	}
	if match.OvertimeStartedAt != nil {
		return nil
	}
	totals, err := f.SumLiveScores(ctx, boutID)
	if err != nil {
		return err
	}
	if match.Status != bout.BoutStatusActive || totals[match.Competitor1ID] != totals[match.Competitor2ID] {
		return fmt.Errorf("bout %s is not active and tied: %w", boutID, errs.ErrConflict)
	}

	match.AdvantageCompetitorID = &advantageID
	match.OvertimeStartedAt = &startedAt
	match.ClockElapsedMs = 0
	match.ClockRecordedAt = nil
	f.Bouts.Bouts[boutID] = match

	return nil
}

// RecordBoutResult refuses a bout with live scores. It can't see bout statuses; the
// service checks those against the bout lookup.
func (f *FakeScoringRepository) RecordBoutResult(
	_ context.Context,
	boutID uuid.UUID,
	scores []scoring.Scoring,
	_ time.Time,
	_ directelimination.AdvanceFunc,
) error {
	if f.Err != nil {
		return f.Err
	}
	for _, stored := range f.Scores {
		if stored.BoutID == boutID && stored.RevokedAt == nil {
			return fmt.Errorf("end bout %s: %w", boutID, errs.ErrConflict)
		}
	}

	for i := range scores {
		scores[i].ID = f.nextID
		f.nextID++
		f.Scores[scores[i].ID] = scores[i]
	}

	return nil
}
