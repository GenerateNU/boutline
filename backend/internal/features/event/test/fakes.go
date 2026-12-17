package test

import (
	"context"
	"fmt"
	"slices"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	tournamentusertest "boutline/internal/features/tournamentuser/test"

	"github.com/google/uuid"
)

var (
	TestTournamentID = uuid.MustParse("00000000-0000-4000-8000-0000000000a1")
	TestAdminID      = uuid.MustParse("00000000-0000-4000-8000-0000000000b1")
	TestRefereeID    = uuid.MustParse("00000000-0000-4000-8000-0000000000b2")
)

func NewTestMemberships() *tournamentusertest.FakeAccessLookup {
	return tournamentusertest.NewFakeAccessLookup(
		tournamentuser.TournamentUser{
			UserID: TestAdminID, TournamentID: TestTournamentID, Role: tournamentuser.TournamentUserRoleAdmin,
		},
		tournamentuser.TournamentUser{
			UserID: TestRefereeID, TournamentID: TestTournamentID, Role: tournamentuser.TournamentUserRoleReferee,
		},
	)
}

var _ event.EventRepository = (*FakeEventRepository)(nil)

type FakeEventRepository struct {
	Events map[uuid.UUID]event.Event
	// Entries maps a competitor to the events its fencer is entered in.
	Entries map[uuid.UUID][]uuid.UUID
	// Competitors maps an event to its competitor count.
	Competitors map[uuid.UUID]int64
	CountCalls  int   // how many times counts were read, to tell one grouped query from one per event
	Err         error // when set, every method fails with it
}

func NewFakeEventRepository(seed ...event.Event) *FakeEventRepository {
	events := make(map[uuid.UUID]event.Event, len(seed))
	for _, seeded := range seed {
		events[seeded.ID] = seeded
	}

	return &FakeEventRepository{Events: events}
}

func (f *FakeEventRepository) CreateEvent(_ context.Context, toCreate *event.Event) error {
	if f.Err != nil {
		return f.Err
	}

	toCreate.ID = uuid.New()
	toCreate.CreatedAt = time.Now()
	toCreate.UpdatedAt = toCreate.CreatedAt
	f.Events[toCreate.ID] = *toCreate

	return nil
}

func (f *FakeEventRepository) GetEventByID(_ context.Context, id uuid.UUID) (*event.Event, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	found, ok := f.Events[id]
	if !ok {
		return nil, fmt.Errorf("select event %s: %w", id, errs.ErrNotFound)
	}

	return &found, nil
}

func (f *FakeEventRepository) ListEvents(
	_ context.Context,
	filter event.EventListFilter,
) ([]event.Event, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	matched := make([]event.Event, 0, len(f.Events))
	for _, candidate := range f.Events {
		if filter.TournamentID != nil && candidate.TournamentID != *filter.TournamentID {
			continue
		}
		if filter.Status != "" && candidate.Status != filter.Status {
			continue
		}
		matched = append(matched, candidate)
	}

	slices.SortFunc(matched, func(a, b event.Event) int {
		return b.CreatedAt.Compare(a.CreatedAt)
	})

	total := int64(len(matched))
	if filter.Offset >= len(matched) {
		return []event.Event{}, total, nil
	}

	matched = matched[filter.Offset:]
	if filter.Limit < len(matched) {
		matched = matched[:filter.Limit]
	}

	return matched, total, nil
}

func (f *FakeEventRepository) ListCompetitorEvents(_ context.Context, competitorID uuid.UUID) ([]event.Event, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	eventIDs, ok := f.Entries[competitorID]
	if !ok {
		return nil, fmt.Errorf("select competitor %s: %w", competitorID, errs.ErrNotFound)
	}

	events := make([]event.Event, 0, len(eventIDs))
	for _, id := range eventIDs {
		events = append(events, f.Events[id])
	}

	return events, nil
}

func (f *FakeEventRepository) CountEventCompetitors(_ context.Context, ids []uuid.UUID) (map[uuid.UUID]int64, error) {
	f.CountCalls++
	if f.Err != nil {
		return nil, f.Err
	}

	counts := make(map[uuid.UUID]int64, len(ids))
	for _, id := range ids {
		if count := f.Competitors[id]; count > 0 {
			counts[id] = count
		}
	}

	return counts, nil
}

func (f *FakeEventRepository) UpdateEventByID(_ context.Context, id uuid.UUID, update event.EventUpdate) error {
	stored, err := f.guard(id, event.EventEditableStatuses())
	if err != nil {
		return err
	}

	if update.Name != nil {
		stored.Name = *update.Name
	}
	if update.Type != nil {
		stored.Type = update.Type
	}
	if update.Weapon != nil {
		stored.Weapon = update.Weapon
	}
	if update.Gender != nil {
		stored.Gender = update.Gender
	}
	if update.AgeCategory != nil {
		stored.AgeCategory = update.AgeCategory
	}
	if update.RatingLimit != nil {
		stored.RatingLimit = update.RatingLimit
	}
	if update.Qualifier != nil {
		stored.Qualifier = *update.Qualifier
	}
	if update.StartTime != nil {
		stored.StartTime = update.StartTime
	}
	for _, column := range update.Clear {
		switch column {
		case "type":
			stored.Type = nil
		case "age_category":
			stored.AgeCategory = nil
		case "rating_limit":
			stored.RatingLimit = nil
		}
	}

	f.save(id, stored)

	return nil
}

func (f *FakeEventRepository) DeleteEventByID(_ context.Context, id uuid.UUID) error {
	if _, err := f.guard(id, event.EventDeletableStatuses()); err != nil {
		return err
	}

	delete(f.Events, id)

	return nil
}

func (f *FakeEventRepository) guard(id uuid.UUID, allowedStatuses []event.EventStatus) (event.Event, error) {
	if f.Err != nil {
		return event.Event{}, f.Err
	}

	stored, ok := f.Events[id]
	if !ok {
		return event.Event{}, fmt.Errorf("update event %s: %w", id, errs.ErrNotFound)
	}

	if len(allowedStatuses) > 0 && !slices.Contains(allowedStatuses, stored.Status) {
		return event.Event{}, fmt.Errorf("update event %s: %w", id, errs.ErrConflict)
	}

	return stored, nil
}

func (f *FakeEventRepository) save(id uuid.UUID, stored event.Event) {
	stored.UpdatedAt = time.Now()
	f.Events[id] = stored
}

var _ event.TournamentLookup = (*FakeTournamentLookup)(nil)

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

func (f *FakeEventRepository) GetVisibleEventByID(ctx context.Context, id uuid.UUID) (*event.Event, error) {
	return f.GetEventByID(ctx, id)
}

func (f *FakeEventRepository) ListVisibleEventIDs(ctx context.Context, ids []uuid.UUID) ([]uuid.UUID, error) {
	var visible []uuid.UUID
	for _, id := range ids {
		if _, err := f.GetEventByID(ctx, id); err == nil {
			visible = append(visible, id)
		}
	}

	return visible, nil
}
