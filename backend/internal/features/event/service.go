package event

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	EventMinPageSize     = 1
	EventDefaultPageSize = 20
	EventMaxPageSize     = 100
)

// TournamentLookup is the subset of the TournamentRepository interface needed here.
type TournamentLookup interface {
	GetTournamentByID(ctx context.Context, id uuid.UUID) (*tournament.Tournament, error)
}

type EventService interface {
	CreateEvent(ctx context.Context, input *EventCreateInput) (*EventOutput, error)
	GetEventByID(ctx context.Context, input *EventIDInput) (*EventOutput, error)
	ListEvents(ctx context.Context, input *EventListInput) (*EventListOutput, error)
	ListCompetitorEvents(ctx context.Context, input *CompetitorEventsInput) (*CompetitorEventsOutput, error)
	UpdateEventByID(ctx context.Context, input *EventUpdateInput) (*EventOutput, error)
	DeleteEventByID(ctx context.Context, input *EventIDInput) (*struct{}, error)
}

type eventService struct {
	repo        EventRepository
	tournaments TournamentLookup
	memberships tournamentuser.AccessLookup
}

func NewEventService(
	repo EventRepository,
	tournaments TournamentLookup,
	memberships tournamentuser.AccessLookup,
) EventService {
	return &eventService{repo: repo, tournaments: tournaments, memberships: memberships}
}

func (s *eventService) CreateEvent(ctx context.Context, input *EventCreateInput) (*EventOutput, error) {
	tournamentID, err := utils.ParseUUID(input.Body.TournamentID, "tournament_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	name := strings.TrimSpace(input.Body.Name)
	if name == "" {
		return nil, errs.HumaError(errs.Public("name must not be blank", errs.ErrInvalidInput))
	}

	tourney, err := s.tournaments.GetTournamentByID(ctx, tournamentID)
	if err != nil {
		if errors.Is(err, errs.ErrNotFound) {
			return nil, errs.HumaError(errs.Public(
				"tournament_id must reference an existing tournament", errs.ErrInvalidInput))
		}
		return nil, errs.HumaError(fmt.Errorf("get tournament: %w", err))
	}
	if err := tournamentuser.RequireRole(ctx, s.memberships, tournamentID, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create event: %w", err))
	}
	if tourney.Status == tournament.TournamentStatusEnded {
		return nil, errs.HumaError(errs.Public("an ended tournament can't get new events", errs.ErrConflict))
	}

	event := &Event{
		TournamentID: tournamentID,
		Format:       EventFormatPoolThenDirectElimination,
		Name:         name,
		Status:       EventStatusUpcoming,
		Type:         input.Body.Type,
		Weapon:       input.Body.Weapon,
		Gender:       input.Body.Gender,
		AgeCategory:  input.Body.AgeCategory,
		RatingLimit:  input.Body.RatingLimit,
		Qualifier:    input.Body.Qualifier != nil && *input.Body.Qualifier,
		StartTime:    input.Body.StartTime,
	}
	if err := s.repo.CreateEvent(ctx, event); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create event: %w", err))
	}

	return &EventOutput{Body: newEventResponse(*event, 0)}, nil
}

func (s *eventService) GetEventByID(ctx context.Context, input *EventIDInput) (*EventOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	event, err := s.repo.GetVisibleEventByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get event: %w", err))
	}

	counts, err := s.repo.CountEventCompetitors(ctx, []uuid.UUID{id})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("count event competitors: %w", err))
	}

	return &EventOutput{Body: newEventResponse(*event, counts[id])}, nil
}

func (s *eventService) ListEvents(ctx context.Context, input *EventListInput) (*EventListOutput, error) {
	if input.Status != "" && !input.Status.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown status %q", input.Status), errs.ErrInvalidInput))
	}

	var tournamentID *uuid.UUID
	if input.TournamentID != "" {
		id, err := utils.ParseUUID(input.TournamentID, "tournament_id")
		if err != nil {
			return nil, errs.HumaError(err)
		}
		tournamentID = &id
	}

	limit := input.Limit
	if limit <= 0 {
		limit = EventDefaultPageSize
	}
	limit = utils.Clamp(limit, EventMinPageSize, EventMaxPageSize)
	offset := max(input.Offset, 0)

	events, total, err := s.repo.ListEvents(ctx, EventListFilter{
		TournamentID: tournamentID,
		Status:       input.Status,
		Limit:        limit,
		Offset:       offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list events: %w", err))
	}

	data, err := s.newEventResponses(ctx, events)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	return &EventListOutput{Body: EventListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func (s *eventService) ListCompetitorEvents(
	ctx context.Context,
	input *CompetitorEventsInput,
) (*CompetitorEventsOutput, error) {
	competitorID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	events, err := s.repo.ListCompetitorEvents(ctx, competitorID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list competitor events: %w", err))
	}

	data, err := s.newEventResponses(ctx, events)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	return &CompetitorEventsOutput{Body: CompetitorEventsBody{Data: data}}, nil
}

func (s *eventService) UpdateEventByID(ctx context.Context, input *EventUpdateInput) (*EventOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	body := input.Body
	if body.Name != nil {
		name := strings.TrimSpace(*body.Name)
		if name == "" {
			return nil, errs.HumaError(errs.Public("name must not be blank", errs.ErrInvalidInput))
		}
		body.Name = &name
	}
	if isEmptyEventUpdate(body) {
		return nil, errs.HumaError(errs.Public("provide at least one field to update", errs.ErrInvalidInput))
	}
	if field, ok := setAndCleared(body); ok {
		return nil, errs.HumaError(errs.Public(field+" can't be both set and cleared", errs.ErrInvalidInput))
	}

	if err := s.requireEventAdmin(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update event: %w", err))
	}

	if err := s.repo.UpdateEventByID(ctx, id, EventUpdate(body)); err != nil {
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(fmt.Errorf("update event: %w",
				errs.Public("only an upcoming event can be edited", err)))
		}
		return nil, errs.HumaError(fmt.Errorf("update event: %w", err))
	}

	event, err := s.repo.GetEventByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get updated event: %w", err))
	}

	counts, err := s.repo.CountEventCompetitors(ctx, []uuid.UUID{id})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("count event competitors: %w", err))
	}

	return &EventOutput{Body: newEventResponse(*event, counts[id])}, nil
}

// newEventResponses counts the competitors of every event with one grouped query.
func (s *eventService) newEventResponses(ctx context.Context, events []Event) ([]EventResponse, error) {
	data := make([]EventResponse, 0, len(events))
	if len(events) == 0 {
		return data, nil
	}

	ids := make([]uuid.UUID, 0, len(events))
	for _, listed := range events {
		ids = append(ids, listed.ID)
	}
	counts, err := s.repo.CountEventCompetitors(ctx, ids)
	if err != nil {
		return nil, fmt.Errorf("count event competitors: %w", err)
	}

	for _, listed := range events {
		data = append(data, newEventResponse(listed, counts[listed.ID]))
	}

	return data, nil
}

func isEmptyEventUpdate(body EventUpdateBody) bool {
	return body.Name == nil && body.Type == nil && body.Weapon == nil && body.Gender == nil &&
		body.AgeCategory == nil && body.RatingLimit == nil && body.Qualifier == nil && body.StartTime == nil &&
		len(body.Clear) == 0
}

// setAndCleared reports the first field the body both sets and asks to clear.
func setAndCleared(body EventUpdateBody) (string, bool) {
	set := map[string]bool{
		"type":         body.Type != nil,
		"age_category": body.AgeCategory != nil,
		"rating_limit": body.RatingLimit != nil,
	}
	for _, field := range body.Clear {
		if set[field] {
			return field, true
		}
	}

	return "", false
}

func (s *eventService) DeleteEventByID(ctx context.Context, input *EventIDInput) (*struct{}, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.requireEventAdmin(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("delete event: %w", err))
	}

	if err := s.repo.DeleteEventByID(ctx, id); err != nil {
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(fmt.Errorf("delete event: %w",
				errs.Public("only an upcoming event can be deleted", err)))
		}
		return nil, errs.HumaError(fmt.Errorf("delete event: %w", err))
	}

	return nil, nil
}

func (s *eventService) requireEventAdmin(ctx context.Context, eventID uuid.UUID) error {
	event, err := s.repo.GetEventByID(ctx, eventID)
	if err != nil {
		return fmt.Errorf("get event: %w", err)
	}

	return tournamentuser.RequireRole(ctx, s.memberships, event.TournamentID, tournamentuser.TournamentUserRoleAdmin)
}
