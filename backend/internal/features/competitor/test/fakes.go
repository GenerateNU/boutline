package test

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/competitor"
	"boutline/internal/features/event"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	tournamentusertest "boutline/internal/features/tournamentuser/test"

	"github.com/google/uuid"
)

var (
	TestTournamentID = uuid.MustParse("b0000000-0000-4000-8000-000000000001")
	TestCreatorID    = uuid.MustParse("c0000000-0000-4000-8000-000000000001")
	TestAdminID      = uuid.MustParse("c0000000-0000-4000-8000-000000000002")
	TestRefereeID    = uuid.MustParse("c0000000-0000-4000-8000-000000000003")
	TestOtherAdminID = uuid.MustParse("c0000000-0000-4000-8000-000000000004")
)

// testEventID is the event every seeded competitor belongs to unless a test changes it.
var testEventID = uuid.MustParse("11111111-1111-1111-1111-111111111111")

// otherTestEventID is a second event of the test tournament, for tests that need competitors in different events.
var otherTestEventID = uuid.MustParse("22222222-2222-2222-2222-222222222222")

// foreignTestEventID is an event of a different tournament, for tests that need an event the caller cannot use.
var foreignTestEventID = uuid.MustParse("33333333-3333-3333-3333-333333333333")

// newHiddenTournamentService is a service in which the caller may not read TestTournamentID.
func newHiddenTournamentService(repo competitor.CompetitorRepository) competitor.CompetitorService {
	memberships := tournamentusertest.NewFakeMembershipLookup()
	memberships.Hidden = map[uuid.UUID]bool{TestTournamentID: true}

	return competitor.NewCompetitorService(repo,
		FakeEventLookup{testEventID: {ID: testEventID, TournamentID: TestTournamentID}},
		FakeTournamentLookup{TestTournamentID: {ID: TestTournamentID, CreatedBy: TestCreatorID}},
		memberships, memberships, FakeAthleteLinker{})
}

func NewTestService(repo competitor.CompetitorRepository) competitor.CompetitorService {
	return NewTestServiceWithAthletes(repo, FakeAthleteLinker{})
}

func NewTestServiceWithAthletes(
	repo competitor.CompetitorRepository,
	athletes competitor.AthleteLinker,
) competitor.CompetitorService {
	memberships := tournamentusertest.NewFakeMembershipLookup(
		tournamentuser.TournamentUser{
			UserID: TestAdminID, TournamentID: TestTournamentID, Role: tournamentuser.TournamentUserRoleAdmin,
		},
		tournamentuser.TournamentUser{
			UserID: TestRefereeID, TournamentID: TestTournamentID, Role: tournamentuser.TournamentUserRoleReferee,
		},
		tournamentuser.TournamentUser{
			UserID: TestOtherAdminID, TournamentID: uuid.New(), Role: tournamentuser.TournamentUserRoleAdmin,
		},
	)

	return competitor.NewCompetitorService(repo,
		FakeEventLookup{
			testEventID:        {ID: testEventID, TournamentID: TestTournamentID},
			otherTestEventID:   {ID: otherTestEventID, TournamentID: TestTournamentID},
			foreignTestEventID: {ID: foreignTestEventID, TournamentID: uuid.New()},
		},
		FakeTournamentLookup{
			TestTournamentID: {ID: TestTournamentID, CreatedBy: TestCreatorID},
		},
		memberships,
		memberships,
		athletes)
}

var _ competitor.AthleteLinker = FakeAthleteLinker{}

type FakeAthleteLinker struct {
	Err      error  // when set, every upsert fails with it
	OnUpsert func() // when set, runs inside every upsert, e.g. to land a competing write first
}

func FakeAthleteID(number string) uuid.UUID {
	return uuid.NewSHA1(uuid.NameSpaceOID, []byte(number))
}

func (f FakeAthleteLinker) UpsertAthleteByMemberNumber(_ context.Context, number string) (uuid.UUID, error) {
	if f.OnUpsert != nil {
		f.OnUpsert()
	}
	if f.Err != nil {
		return uuid.Nil, f.Err
	}
	return FakeAthleteID(number), nil
}

var _ competitor.CompetitorRepository = (*FakeCompetitorRepository)(nil)

type FakeCompetitorRepository struct {
	Competitors map[uuid.UUID]competitor.Competitor
	Err         error              // when set, every method fails with it
	DeleteErr   error              // when set, only DeleteCompetitor fails with it, after Err is checked
	Fenced      map[uuid.UUID]bool // competitors DeleteCompetitor refuses with errs.ErrConflict
}

func NewFakeCompetitorRepository(seed ...competitor.Competitor) *FakeCompetitorRepository {
	competitors := make(map[uuid.UUID]competitor.Competitor, len(seed))
	for _, seeded := range seed {
		competitors[seeded.ID] = seeded
	}
	return &FakeCompetitorRepository{Competitors: competitors}
}

func (f *FakeCompetitorRepository) memberNumberTaken(eventID uuid.UUID, number *string, except uuid.UUID) bool {
	if number == nil {
		return false
	}
	for id, existing := range f.Competitors {
		if id != except && existing.EventID == eventID &&
			existing.MemberNumber != nil && *existing.MemberNumber == *number {
			return true
		}
	}
	return false
}

func duplicateMemberNumber(op string) error {
	return fmt.Errorf("%s: %w", op,
		errs.Public(competitor.DuplicateMemberNumberMessage, errs.ErrDuplicate))
}

func (f *FakeCompetitorRepository) CreateCompetitor(_ context.Context, toCreate *competitor.Competitor) error {
	if f.Err != nil {
		return f.Err
	}
	if f.memberNumberTaken(toCreate.EventID, toCreate.MemberNumber, uuid.Nil) {
		return duplicateMemberNumber("create competitor")
	}
	toCreate.ID = uuid.New()
	toCreate.CreatedAt = time.Now()
	toCreate.UpdatedAt = toCreate.CreatedAt
	f.Competitors[toCreate.ID] = *toCreate
	return nil
}

func (f *FakeCompetitorRepository) GetCompetitorByID(
	_ context.Context,
	id uuid.UUID,
) (*competitor.Competitor, error) {
	if f.Err != nil {
		return nil, f.Err
	}
	found, ok := f.Competitors[id]
	if !ok {
		return nil, fmt.Errorf("select competitor %s: %w", id, errs.ErrNotFound)
	}
	return &found, nil
}

func (f *FakeCompetitorRepository) ListCompetitors(
	_ context.Context,
	filter competitor.CompetitorListFilter,
) ([]competitor.Competitor, int64, int64, error) {
	if f.Err != nil {
		return nil, 0, 0, f.Err
	}
	term := strings.ToLower(filter.Term)
	matched := make([]competitor.Competitor, 0, len(f.Competitors))
	for _, candidate := range f.Competitors {
		if filter.EventID != nil && candidate.EventID != *filter.EventID {
			continue
		}
		if filter.TournamentID != nil && candidate.TournamentID != *filter.TournamentID {
			continue
		}
		if filter.Rating != nil && candidate.Rating != *filter.Rating {
			continue
		}
		if filter.Gender != nil && candidate.Gender != *filter.Gender {
			continue
		}
		if filter.Birthdate != nil && !candidate.Birthdate.Equal(*filter.Birthdate) {
			continue
		}
		if filter.Division != nil && candidate.Division != *filter.Division {
			continue
		}
		if filter.CheckedIn != nil && (candidate.CheckedInAt != nil) != *filter.CheckedIn {
			continue
		}
		if filter.Team != nil && filter.ExactTeam && candidate.Team != *filter.Team {
			continue
		}
		if filter.Team != nil && !filter.ExactTeam &&
			!strings.Contains(strings.ToLower(candidate.Team), strings.ToLower(*filter.Team)) {
			continue
		}
		// The fake has no events table, so weapon/age category are read off the
		// seeded Event pointer; the real query reaches them through event_id instead.
		if filter.Weapon != nil && (candidate.Event == nil || candidate.Event.Weapon == nil ||
			*candidate.Event.Weapon != *filter.Weapon) {
			continue
		}
		if filter.AgeCategory != nil && (candidate.Event == nil || candidate.Event.AgeCategory == nil ||
			*candidate.Event.AgeCategory != *filter.AgeCategory) {
			continue
		}
		if len(filter.IDs) > 0 && !slices.Contains(filter.IDs, candidate.ID) {
			continue
		}
		haystack := candidate.FirstName + " " + candidate.LastName
		if !strings.Contains(strings.ToLower(haystack), term) {
			continue
		}
		matched = append(matched, candidate)
	}
	// Ordered by last name rather than created_at, so iterating a map still
	// yields the same page on every run. No tiebreaker is needed because the
	// seeded data has unique last names.
	slices.SortFunc(matched, func(a, b competitor.Competitor) int {
		return strings.Compare(a.LastName, b.LastName)
	})

	total, checkedIn := int64(len(matched)), int64(0)
	for _, c := range matched {
		if c.CheckedInAt != nil {
			checkedIn++
		}
	}
	if filter.Offset >= len(matched) {
		return []competitor.Competitor{}, total, checkedIn, nil
	}
	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}
	return matched, total, checkedIn, nil
}

func (f *FakeCompetitorRepository) ListCompetitorTeams(
	_ context.Context,
	filter competitor.CompetitorTeamListFilter,
) ([]competitor.CompetitorTeamCount, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}
	term := strings.ToLower(filter.Term)
	counts := make(map[string]int64)
	for _, candidate := range f.Competitors {
		if filter.TournamentID != nil && candidate.TournamentID != *filter.TournamentID {
			continue
		}
		if candidate.Team == "" {
			continue
		}
		if strings.Contains(strings.ToLower(candidate.Team), term) {
			counts[candidate.Team]++
		}
	}

	matched := make([]competitor.CompetitorTeamCount, 0, len(counts))
	for team, count := range counts {
		matched = append(matched, competitor.CompetitorTeamCount{Team: team, Count: count})
	}
	// Ordered by team name rather than a real word-similarity score, since
	// the fake only does substring matching -- real ranking is covered by
	// the database-backed tests in internal/tests.
	slices.SortFunc(matched, func(a, b competitor.CompetitorTeamCount) int {
		return strings.Compare(a.Team, b.Team)
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []competitor.CompetitorTeamCount{}, total, nil
	}
	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}
	return matched, total, nil
}

func (f *FakeCompetitorRepository) ListCompetitorClubs(
	_ context.Context,
	filter competitor.CompetitorClubListFilter,
) ([]competitor.CompetitorTeamCount, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}
	term := strings.ToLower(filter.Term)
	counts := make(map[string]int64)
	for _, candidate := range f.Competitors {
		for _, club := range []*string{candidate.PrimaryClub, candidate.SecondaryClub} {
			if club != nil && *club != "" && strings.Contains(strings.ToLower(*club), term) {
				counts[*club]++
			}
		}
	}

	matched := make([]competitor.CompetitorTeamCount, 0, len(counts))
	for club, count := range counts {
		matched = append(matched, competitor.CompetitorTeamCount{Team: club, Count: count})
	}
	slices.SortFunc(matched, func(a, b competitor.CompetitorTeamCount) int {
		return strings.Compare(a.Team, b.Team)
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []competitor.CompetitorTeamCount{}, total, nil
	}
	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}
	return matched, total, nil
}

func (f *FakeCompetitorRepository) UpdateCompetitorByID(
	_ context.Context,
	id uuid.UUID,
	update competitor.CompetitorUpdate,
) error {
	if f.Err != nil {
		return f.Err
	}
	stored, ok := f.Competitors[id]
	if !ok {
		return fmt.Errorf("update competitor %s: %w", id, errs.ErrNotFound)
	}
	if update.MemberNumber != nil &&
		f.memberNumberTaken(stored.EventID, emptyToNil(*update.MemberNumber), id) {
		return duplicateMemberNumber(fmt.Sprintf("update competitor %s", id))
	}

	if update.FirstName != nil {
		stored.FirstName = *update.FirstName
	}
	if update.LastName != nil {
		stored.LastName = *update.LastName
	}
	if update.Gender != nil {
		stored.Gender = *update.Gender
	}
	if update.Birthdate != nil {
		stored.Birthdate = *update.Birthdate
	}
	if update.Division != nil {
		stored.Division = *update.Division
	}
	if update.Rating != nil {
		stored.Rating = *update.Rating
	}
	if update.RatingYear != nil {
		stored.RatingYear = update.RatingYear
	}
	if update.PrimaryClub != nil {
		stored.PrimaryClub = emptyToNil(*update.PrimaryClub)
	}
	if update.SecondaryClub != nil {
		stored.SecondaryClub = emptyToNil(*update.SecondaryClub)
	}
	if update.MemberNumber != nil {
		stored.MemberNumber = emptyToNil(*update.MemberNumber)
		stored.AthleteID = nil
	}
	if update.Team != nil {
		stored.Team = *update.Team
	}
	if update.CheckedInAt != nil {
		stored.CheckedInAt = nil
		if !update.CheckedInAt.IsZero() {
			checkedInAt := *update.CheckedInAt
			stored.CheckedInAt = &checkedInAt
		}
	}
	stored.UpdatedAt = time.Now()
	f.Competitors[id] = stored
	return nil
}

func (f *FakeCompetitorRepository) DeleteCompetitor(_ context.Context, id uuid.UUID) error {
	if f.Err != nil {
		return f.Err
	}
	if f.DeleteErr != nil {
		return f.DeleteErr
	}
	if _, ok := f.Competitors[id]; !ok {
		return fmt.Errorf("delete competitor %s: %w", id, errs.ErrNotFound)
	}
	if f.Fenced[id] {
		return fmt.Errorf("delete competitor %s: %w", id, errs.ErrConflict)
	}
	delete(f.Competitors, id)
	return nil
}

func (f *FakeCompetitorRepository) ListCompetitorIDsInTournament(
	_ context.Context,
	tournamentID uuid.UUID,
	ids []uuid.UUID,
) ([]uuid.UUID, error) {
	if f.Err != nil {
		return nil, f.Err
	}
	found := make([]uuid.UUID, 0, len(ids))
	for _, id := range ids {
		if stored, ok := f.Competitors[id]; ok && stored.TournamentID == tournamentID {
			found = append(found, id)
		}
	}
	return found, nil
}

func (f *FakeCompetitorRepository) SetCompetitorsCheckedInAt(
	_ context.Context,
	ids []uuid.UUID,
	checkedInAt time.Time,
) error {
	if f.Err != nil {
		return f.Err
	}
	for _, id := range ids {
		stored, ok := f.Competitors[id]
		if !ok {
			continue
		}
		stored.CheckedInAt = nil
		if !checkedInAt.IsZero() {
			stored.CheckedInAt = &checkedInAt
		}
		f.Competitors[id] = stored
	}
	return nil
}

func (f *FakeCompetitorRepository) SetCompetitorAthlete(
	_ context.Context,
	id uuid.UUID,
	memberNumber string,
	athleteID uuid.UUID,
) error {
	if f.Err != nil {
		return f.Err
	}
	stored, ok := f.Competitors[id]
	if !ok || stored.MemberNumber == nil || *stored.MemberNumber != memberNumber {
		return nil
	}
	stored.AthleteID = &athleteID
	f.Competitors[id] = stored
	return nil
}

var _ competitor.EventLookup = FakeEventLookup(nil)

type FakeEventLookup map[uuid.UUID]event.Event

func (f FakeEventLookup) GetEventByID(_ context.Context, id uuid.UUID) (*event.Event, error) {
	found, ok := f[id]
	if !ok {
		return nil, fmt.Errorf("select event %s: %w", id, errs.ErrNotFound)
	}
	return &found, nil
}

var _ competitor.TournamentLookup = FakeTournamentLookup(nil)

type FakeTournamentLookup map[uuid.UUID]tournament.Tournament

func (f FakeTournamentLookup) GetTournamentByID(
	_ context.Context,
	id uuid.UUID,
) (*tournament.Tournament, error) {
	found, ok := f[id]
	if !ok {
		return nil, fmt.Errorf("select tournament %s: %w", id, errs.ErrNotFound)
	}
	return &found, nil
}

// emptyToNil mirrors real repository; stores NULL for a cleared field.
func emptyToNil(value string) *string {
	if value == "" {
		return nil
	}
	return &value
}
