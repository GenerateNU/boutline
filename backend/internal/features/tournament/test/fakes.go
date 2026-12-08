package test

import (
	"context"
	"fmt"
	"math"
	"slices"
	"strings"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"

	"github.com/google/uuid"
)

var (
	TestAdminID    = uuid.New()
	TestRefereeID  = uuid.New()
	TestStrangerID = uuid.New()
)

// Caller is who a request runs as. The zero value is the admin, so a test that
// does not care about authorization still passes the role check.
type Caller int

const (
	CallerAdmin Caller = iota
	CallerReferee
	CallerStranger
	CallerAnonymous
)

func (c Caller) Context(ctx context.Context) context.Context {
	switch c {
	case CallerReferee:
		return session.WithUserID(ctx, TestRefereeID)
	case CallerStranger:
		return session.WithUserID(ctx, TestStrangerID)
	case CallerAnonymous:
		return ctx
	default:
		return session.WithUserID(ctx, TestAdminID)
	}
}

// Staff is the admin and the referee of a tournament, to seed the membership fake with.
func Staff(tournamentID uuid.UUID) []tournamentuser.TournamentUser {
	return []tournamentuser.TournamentUser{
		{TournamentID: tournamentID, UserID: TestAdminID, Role: tournamentuser.TournamentUserRoleAdmin},
		{TournamentID: tournamentID, UserID: TestRefereeID, Role: tournamentuser.TournamentUserRoleReferee},
	}
}

var _ tournament.TournamentRepository = (*FakeTournamentRepository)(nil)

type FakeTournamentRepository struct {
	Tournaments map[uuid.UUID]tournament.Tournament
	Clubs       map[uuid.UUID][]string        // clubs of each tournament's competitors, for the club filter
	Members     *FakeTournamentUserRepository // when set, a create writes its memberships here, as the real one does
	EventCounts map[uuid.UUID]FakeEventCounts // per tournament; a missing entry means no events
	Err         error                         // when set, every method fails with it
}

type FakeEventCounts struct {
	Total, WithoutPools int64
}

func NewFakeTournamentRepository(seed ...tournament.Tournament) *FakeTournamentRepository {
	tournaments := make(map[uuid.UUID]tournament.Tournament, len(seed))
	for _, seeded := range seed {
		tournaments[seeded.ID] = seeded
	}

	return &FakeTournamentRepository{Tournaments: tournaments}
}

func (f *FakeTournamentRepository) CreateTournament(_ context.Context, toCreate *tournament.Tournament) error {
	if f.Err != nil {
		return f.Err
	}

	for _, existing := range f.Tournaments {
		if existing.Code == toCreate.Code {
			return fmt.Errorf("create tournament: %w", errs.ErrDuplicate)
		}
	}

	toCreate.ID = uuid.New()
	toCreate.CreatedAt = time.Now()
	toCreate.UpdatedAt = toCreate.CreatedAt
	for i := range toCreate.Memberships {
		membership := &toCreate.Memberships[i]
		membership.TournamentID = toCreate.ID
		if f.Members != nil {
			f.Members.Memberships[keyOf(membership.TournamentID, membership.UserID)] = *membership
		}
	}
	f.Tournaments[toCreate.ID] = *toCreate

	return nil
}

func (f *FakeTournamentRepository) GetVisibleTournamentByID(ctx context.Context, id uuid.UUID) (*tournament.Tournament, error) {
	return f.GetTournamentByID(ctx, id)
}

func (f *FakeTournamentRepository) GetTournamentByID(_ context.Context, id uuid.UUID) (*tournament.Tournament, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Tournaments[id]
	if !ok {
		return nil, fmt.Errorf("select tournament %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakeTournamentRepository) GetTournamentByCode(_ context.Context, code string) (*tournament.Tournament, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	for _, candidate := range f.Tournaments {
		if candidate.Code == code {
			return &candidate, nil
		}
	}

	return nil, fmt.Errorf("select tournament by code: %w", errs.ErrNotFound)
}

func (f *FakeTournamentRepository) ListTournaments(
	_ context.Context,
	filter tournament.TournamentListFilter,
) ([]tournament.Tournament, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	term := strings.ToLower(filter.Term)
	matched := make([]tournament.Tournament, 0, len(f.Tournaments))
	for _, candidate := range f.Tournaments {
		if filter.Status != "" && candidate.Status != filter.Status {
			continue
		}
		if filter.Visibility != "" && candidate.Visibility != filter.Visibility {
			continue
		}
		if !filter.StartFrom.IsZero() || !filter.StartTo.IsZero() {
			start := candidate.StartTime
			if start == nil ||
				(!filter.StartFrom.IsZero() && start.Before(filter.StartFrom)) ||
				(!filter.StartTo.IsZero() && !start.Before(filter.StartTo)) {
				continue
			}
		}
		if filter.Country != "" && (candidate.Country == nil || *candidate.Country != filter.Country) {
			continue
		}
		if filter.StateCode != "" &&
			(candidate.StateCode == nil || *candidate.StateCode != filter.StateCode) {
			continue
		}
		if near := filter.Near; near != nil && !withinRadius(candidate, near) {
			continue
		}
		if filter.AssociatedUserID != uuid.Nil && candidate.CreatedBy != filter.AssociatedUserID &&
			!f.hasMember(candidate.ID, filter.AssociatedUserID) {
			continue
		}
		if filter.Club != "" && !clubsContain(f.Clubs[candidate.ID], filter.Club) {
			continue
		}
		if !strings.Contains(strings.ToLower(candidate.Name), term) {
			continue
		}
		matched = append(matched, candidate)
	}

	slices.SortFunc(matched, func(a, b tournament.Tournament) int {
		return strings.Compare(a.Name, b.Name)
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []tournament.Tournament{}, total, nil
	}

	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}

	return matched, total, nil
}

func (f *FakeTournamentRepository) hasMember(tournamentID, userID uuid.UUID) bool {
	if f.Members == nil {
		return false
	}
	_, ok := f.Members.Memberships[keyOf(tournamentID, userID)]
	return ok
}

// clubsContain approximates trigram word similarity with a case-insensitive
// substring scan, since the fake has no pg_trgm to match against.
func clubsContain(clubs []string, term string) bool {
	term = strings.ToLower(term)
	for _, club := range clubs {
		if strings.Contains(strings.ToLower(club), term) {
			return true
		}
	}
	return false
}

func (f *FakeTournamentRepository) UpdateTournamentByID(
	_ context.Context,
	id uuid.UUID,
	update tournament.TournamentUpdate,
) error {
	stored, err := f.guard(id, tournament.TournamentEditableStatuses())
	if err != nil {
		return err
	}

	if update.Name != nil {
		stored.Name = *update.Name
	}
	if update.Visibility != nil {
		stored.Visibility = *update.Visibility
	}
	if update.StartTime != nil {
		stored.StartTime = update.StartTime
	}
	if update.Venue != nil {
		stored.Venue = nilIfEmpty(*update.Venue)
	}
	if update.Location != nil {
		stored.Latitude = &update.Location.Latitude
		stored.Longitude = &update.Location.Longitude
		stored.City = nilIfEmptyFakePtr(update.Location.City)
		stored.StateCode = nilIfEmptyFakePtr(update.Location.StateCode)
		stored.Country = nilIfEmptyFakePtr(update.Location.Country)
	}
	if update.ClearLocation {
		stored.Latitude = nil
		stored.Longitude = nil
		stored.City = nil
		stored.StateCode = nil
		stored.Country = nil
	}
	if update.SanctioningAuthority != nil {
		stored.SanctioningAuthority = update.SanctioningAuthority
		if *update.SanctioningAuthority == "" {
			stored.SanctioningAuthority = nil
		}
	}

	f.save(id, stored)

	return nil
}

func nilIfEmpty(value string) *string {
	if value == "" {
		return nil
	}

	return &value
}

func nilIfEmptyFakePtr(value *string) *string {
	if value == nil || *value == "" {
		return nil
	}

	return value
}

func (f *FakeTournamentRepository) ListTournamentCountries(
	_ context.Context,
	filter tournament.TournamentCountryFilter,
) ([]tournament.TournamentCountryCount, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	counts := map[string]int64{}
	for _, candidate := range f.Tournaments {
		if candidate.Country == nil || *candidate.Country == "" {
			continue
		}
		if filter.Visibility != "" && candidate.Visibility != filter.Visibility {
			continue
		}
		counts[*candidate.Country]++
	}

	grouped := make([]tournament.TournamentCountryCount, 0, len(counts))
	for code, count := range counts {
		grouped = append(grouped, tournament.TournamentCountryCount{Code: code, TournamentCount: count})
	}
	slices.SortFunc(grouped, func(a, b tournament.TournamentCountryCount) int {
		return strings.Compare(a.Code, b.Code)
	})

	total := int64(len(grouped))
	if filter.Offset >= len(grouped) {
		return []tournament.TournamentCountryCount{}, total, nil
	}

	grouped = grouped[filter.Offset:]
	if filter.Limit < len(grouped) {
		grouped = grouped[:filter.Limit]
	}

	return grouped, total, nil
}

func (f *FakeTournamentRepository) TransitionTournamentByID(
	_ context.Context,
	id uuid.UUID,
	transition tournament.TournamentTransition,
) error {
	stored, err := f.guard(id, transition.From)
	if err != nil {
		return err
	}

	stored.Status = transition.To
	if transition.StartedAt != nil {
		stored.StartedAt = transition.StartedAt
	}
	if transition.CompletedAt != nil {
		stored.CompletedAt = transition.CompletedAt
	}

	f.save(id, stored)

	return nil
}

func (f *FakeTournamentRepository) WithLockedTournament(
	_ context.Context,
	id uuid.UUID,
	fn func(repo tournament.TournamentRepository, locked tournament.LockedTournament) error,
) error {
	if f.Err != nil {
		return f.Err
	}

	stored, ok := f.Tournaments[id]
	if !ok {
		return fmt.Errorf("lock tournament %s: %w", id, errs.ErrNotFound)
	}

	counts := f.EventCounts[id]

	return fn(f, tournament.LockedTournament{
		Status:             stored.Status,
		EventCount:         counts.Total,
		EventsWithoutPools: counts.WithoutPools,
	})
}

func (f *FakeTournamentRepository) guard(
	id uuid.UUID,
	allowedStatuses []tournament.TournamentStatus,
) (tournament.Tournament, error) {
	if f.Err != nil {
		return tournament.Tournament{}, f.Err
	}

	stored, ok := f.Tournaments[id]
	if !ok {
		return tournament.Tournament{}, fmt.Errorf("update tournament %s: %w", id, errs.ErrNotFound)
	}

	if len(allowedStatuses) > 0 && !slices.Contains(allowedStatuses, stored.Status) {
		return tournament.Tournament{}, fmt.Errorf("update tournament %s: %w", id, errs.ErrConflict)
	}

	return stored, nil
}

func (f *FakeTournamentRepository) save(id uuid.UUID, stored tournament.Tournament) {
	stored.UpdatedAt = time.Now()
	f.Tournaments[id] = stored
}

var _ tournamentuser.TournamentUserRepository = (*FakeTournamentUserRepository)(nil)

type membershipKey struct {
	TournamentID uuid.UUID
	UserID       uuid.UUID
}

type FakeTournamentUserRepository struct {
	Memberships map[membershipKey]tournamentuser.TournamentUser
	Tournaments map[uuid.UUID]tournament.Tournament
	// Names holds {first, last} per user id, standing in for the users table.
	Names map[uuid.UUID][2]string
	// Emails per user id, and the pools each one referees in the tournament.
	Emails map[uuid.UUID]string
	Pools  map[uuid.UUID][]uuid.UUID
	// Events and Bouts are the ones each user referees; Statuses and Assignments
	// are what the real query would compute for them.
	Events      map[uuid.UUID][]uuid.UUID
	Bouts       map[uuid.UUID][]uuid.UUID
	Statuses    map[uuid.UUID]tournamentuser.MemberStatus
	Assignments map[uuid.UUID]*tournamentuser.MemberAssignment
	// Hidden holds the tournaments the caller may not read.
	Hidden map[uuid.UUID]bool
	Err    error
}

func NewFakeTournamentUserRepository(seed ...tournamentuser.TournamentUser) *FakeTournamentUserRepository {
	memberships := make(map[membershipKey]tournamentuser.TournamentUser, len(seed))
	for _, seeded := range seed {
		memberships[keyOf(seeded.TournamentID, seeded.UserID)] = seeded
	}

	return &FakeTournamentUserRepository{
		Memberships: memberships,
		Tournaments: map[uuid.UUID]tournament.Tournament{},
		Names:       map[uuid.UUID][2]string{},
	}
}

func keyOf(tournamentID, userID uuid.UUID) membershipKey {
	return membershipKey{TournamentID: tournamentID, UserID: userID}
}

func (f *FakeTournamentUserRepository) CreateTournamentUser(
	_ context.Context,
	membership *tournamentuser.TournamentUser,
) error {
	if f.Err != nil {
		return f.Err
	}

	key := keyOf(membership.TournamentID, membership.UserID)
	if _, exists := f.Memberships[key]; exists {
		return fmt.Errorf("create tournament user: %w", errs.ErrDuplicate)
	}

	membership.CreatedAt = time.Now()
	membership.UpdatedAt = membership.CreatedAt
	f.Memberships[key] = *membership

	return nil
}

func (f *FakeTournamentUserRepository) GetTournamentUser(
	_ context.Context,
	tournamentID, userID uuid.UUID,
) (*tournamentuser.TournamentUser, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Memberships[keyOf(tournamentID, userID)]
	if !ok {
		return nil, fmt.Errorf("select tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakeTournamentUserRepository) IsTournamentVisible(_ context.Context, tournamentID uuid.UUID) (bool, error) {
	if f.Err != nil {
		return false, f.Err
	}

	return !f.Hidden[tournamentID], nil
}

func (f *FakeTournamentUserRepository) ListRolesByUser(
	_ context.Context,
	userID uuid.UUID,
	tournamentIDs []uuid.UUID,
) (map[uuid.UUID]tournamentuser.TournamentUserRole, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	roles := map[uuid.UUID]tournamentuser.TournamentUserRole{}
	for _, tournamentID := range tournamentIDs {
		if membership, ok := f.Memberships[keyOf(tournamentID, userID)]; ok {
			roles[tournamentID] = membership.Role
		}
	}

	return roles, nil
}

func (f *FakeTournamentUserRepository) ListMembersByTournament(
	_ context.Context,
	tournamentID uuid.UUID,
	filter tournamentuser.TournamentUserFilter,
) ([]tournamentuser.TournamentMember, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	term := strings.ToLower(filter.Term)
	matched := make([]tournamentuser.TournamentMember, 0, len(f.Memberships))
	for _, candidate := range f.Memberships {
		if candidate.TournamentID != tournamentID {
			continue
		}
		if filter.Role != "" && candidate.Role != filter.Role {
			continue
		}

		name := f.Names[candidate.UserID]
		if !strings.Contains(strings.ToLower(name[0]+" "+name[1]), term) {
			continue
		}
		email := f.Emails[candidate.UserID]
		if !strings.Contains(strings.ToLower(email), strings.ToLower(filter.Email)) {
			continue
		}
		if filter.PoolID != nil && !slices.Contains(f.Pools[candidate.UserID], *filter.PoolID) {
			continue
		}
		if filter.EventID != nil && !slices.Contains(f.Events[candidate.UserID], *filter.EventID) {
			continue
		}
		if filter.BoutID != nil && !slices.Contains(f.Bouts[candidate.UserID], *filter.BoutID) {
			continue
		}
		status := f.Statuses[candidate.UserID]
		if status == "" {
			status = tournamentuser.MemberStatusAvailable
		}
		if filter.Status != "" && status != filter.Status {
			continue
		}

		matched = append(matched, tournamentuser.TournamentMember{
			TournamentUser: candidate,
			FirstName:      name[0],
			LastName:       name[1],
			Email:          email,
			Status:         status,
			Assignment:     f.Assignments[candidate.UserID],
		})
	}

	// Ordered by user id, not the repository's created_at, so that iterating a
	// map still yields the same page on every run.
	slices.SortFunc(matched, func(a, b tournamentuser.TournamentMember) int {
		return strings.Compare(a.UserID.String(), b.UserID.String())
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []tournamentuser.TournamentMember{}, total, nil
	}

	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}

	return matched, total, nil
}

func (f *FakeTournamentUserRepository) ListTournamentsByUser(
	_ context.Context,
	userID uuid.UUID,
	limit, offset int,
) ([]tournament.Tournament, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	matched := make([]tournament.Tournament, 0, len(f.Memberships))
	for _, candidate := range f.Memberships {
		if candidate.UserID != userID {
			continue
		}
		if joined, ok := f.Tournaments[candidate.TournamentID]; ok {
			matched = append(matched, joined)
		}
	}

	slices.SortFunc(matched, func(a, b tournament.Tournament) int {
		return strings.Compare(a.Name, b.Name)
	})

	total := int64(len(matched))
	if offset >= len(matched) {
		return []tournament.Tournament{}, total, nil
	}

	matched = matched[offset:]
	if limit < len(matched) {
		matched = matched[:limit]
	}

	return matched, total, nil
}

func (f *FakeTournamentUserRepository) UpdateTournamentUserRole(
	_ context.Context,
	tournamentID, userID uuid.UUID,
	role tournamentuser.TournamentUserRole,
) error {
	if f.Err != nil {
		return f.Err
	}

	key := keyOf(tournamentID, userID)
	stored, ok := f.Memberships[key]
	if !ok {
		return fmt.Errorf("update tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
	}

	stored.Role = role
	stored.UpdatedAt = time.Now()
	f.Memberships[key] = stored

	return nil
}

func (f *FakeTournamentUserRepository) DeleteTournamentUser(
	_ context.Context,
	tournamentID, userID uuid.UUID,
) error {
	if f.Err != nil {
		return f.Err
	}

	key := keyOf(tournamentID, userID)
	if _, ok := f.Memberships[key]; !ok {
		return fmt.Errorf("delete tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
	}
	if f.Statuses[userID] == tournamentuser.MemberStatusOccupied {
		return fmt.Errorf("delete occupied tournament user %s/%s: %w", tournamentID, userID, errs.ErrConflict)
	}

	delete(f.Memberships, key)

	return nil
}

// Mirrors the repository's box-then-haversine query rather than just the box, so
// a fake-backed test and the real query agree at the circle's corners.
func withinRadius(candidate tournament.Tournament, near *tournament.NearFilter) bool {
	if candidate.Latitude == nil || candidate.Longitude == nil {
		return false
	}

	latitude, longitude := *candidate.Latitude, *candidate.Longitude
	if latitude < near.MinLat || latitude > near.MaxLat ||
		longitude < near.MinLon || longitude > near.MaxLon {
		return false
	}

	return haversineMiles(latitude, longitude, near.Latitude, near.Longitude) <= near.RadiusMi
}

func haversineMiles(lat1, lon1, lat2, lon2 float64) float64 {
	radians := func(degrees float64) float64 { return degrees * math.Pi / 180 }

	return 7917.5117 * math.Asin(math.Sqrt(
		math.Pow(math.Sin(radians(lat1-lat2)/2), 2)+
			math.Cos(radians(lat2))*math.Cos(radians(lat1))*
				math.Pow(math.Sin(radians(lon1-lon2)/2), 2)))
}
