package directelimination

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	DirectEliminationMinPageSize     = 1
	DirectEliminationDefaultPageSize = 20
	DirectEliminationMaxPageSize     = 100
)

/*
DirectElimination mainly exists to show the type of a tournament stage, so we might not use all of these methods (as in, the work is deferred to the tournament service to change/update the state of a tournament).
*/
type DirectEliminationService interface {
	CreateDirectElimination(ctx context.Context, input *DirectEliminationCreateInput) (*DirectEliminationCreateOutput, error)
	GetDirectEliminationByID(ctx context.Context, input *DirectEliminationIDInput) (*DirectEliminationOutput, error)
	ListDirectElimination(ctx context.Context, input *DirectEliminationListInput) (*DirectEliminationListOutput, error)
	UpdateDirectEliminationByID(ctx context.Context, input *DirectEliminationUpdateInput) (*DirectEliminationOutput, error)
	DeleteDirectEliminationByID(ctx context.Context, input *DirectEliminationIDInput) (*struct{}, error)
	StartDirectElimination(ctx context.Context, input *DirectEliminationIDInput) (*DirectEliminationOutput, error)
	CompleteDirectElimination(ctx context.Context, input *DirectEliminationIDInput) (*DirectEliminationOutput, error)
}

type EventLookup interface {
	GetEventByID(ctx context.Context, id uuid.UUID) (*event.Event, error)
}

type directEliminationService struct {
	repo        DirectEliminationRepository
	events      EventLookup
	memberships tournamentuser.MembershipLookup
	visibility  tournamentuser.VisibilityLookup
}

func NewDirectEliminationService(
	repo DirectEliminationRepository,
	events EventLookup,
	memberships tournamentuser.MembershipLookup,
	visibility tournamentuser.VisibilityLookup,
) DirectEliminationService {
	return &directEliminationService{repo: repo, events: events, memberships: memberships, visibility: visibility}
}

// requireEventAdmin is for bodies that name an event: the event must exist and
// the caller must run its tournament.
func (s *directEliminationService) requireEventAdmin(ctx context.Context, eventID uuid.UUID) error {
	ev, err := s.events.GetEventByID(ctx, eventID)
	if err != nil {
		return fmt.Errorf("get event: %w", err)
	}

	return tournamentuser.RequireRole(ctx, s.memberships, ev.TournamentID, tournamentuser.TournamentUserRoleAdmin)
}

func (s *directEliminationService) requireAdmin(ctx context.Context, id uuid.UUID) error {
	tournamentID, err := s.repo.GetDirectEliminationTournamentID(ctx, id)
	if err != nil {
		return err
	}

	return tournamentuser.RequireRole(ctx, s.memberships, tournamentID, tournamentuser.TournamentUserRoleAdmin)
}

func (s *directEliminationService) CreateDirectElimination(
	ctx context.Context,
	input *DirectEliminationCreateInput,
) (*DirectEliminationCreateOutput, error) {
	eventID, err := utils.ParseUUID(input.Body.EventID, "event_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.requireEventAdmin(ctx, eventID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create direct elimination: %w", err))
	}

	de := &DirectElimination{
		EventID: eventID,
		Status:  DirectEliminationStatusUpcoming,
	}

	created, err := s.repo.CreateDirectElimination(ctx, de)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("create direct elimination: %w", err))
	}

	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}

	return &DirectEliminationCreateOutput{Status: status, Body: newDirectEliminationResponse(*de)}, nil
}

func (s *directEliminationService) GetDirectEliminationByID(
	ctx context.Context,
	input *DirectEliminationIDInput,
) (*DirectEliminationOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	tournamentID, err := s.repo.GetDirectEliminationTournamentID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get direct elimination: %w", err))
	}
	if err := tournamentuser.RequireVisible(ctx, s.visibility, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("get direct elimination: %w", err))
	}

	de, err := s.repo.GetDirectEliminationByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get direct elimination: %w", err))
	}

	return &DirectEliminationOutput{Body: newDirectEliminationResponse(*de)}, nil
}

func (s *directEliminationService) ListDirectElimination(
	ctx context.Context,
	input *DirectEliminationListInput,
) (*DirectEliminationListOutput, error) {
	filter := DirectEliminationListFilter{}

	if input.EventID != "" {
		eventID, err := utils.ParseUUID(input.EventID, "event_id")
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.EventID = &eventID
	}

	if input.Status != "" {
		if !input.Status.IsValid() {
			return nil, errs.HumaError(errs.Public(
				fmt.Sprintf("unknown status %q", input.Status), errs.ErrInvalidInput))
		}
		status := input.Status
		filter.Status = &status
	}

	limit := input.Limit
	if limit <= 0 {
		limit = DirectEliminationDefaultPageSize
	}
	filter.Limit = utils.Clamp(limit, DirectEliminationMinPageSize, DirectEliminationMaxPageSize)
	filter.Offset = max(input.Offset, 0)

	rounds, total, err := s.repo.ListDirectElimination(ctx, filter)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list direct elimination: %w", err))
	}

	data := make([]DirectEliminationResponse, 0, len(rounds))
	for _, listed := range rounds {
		data = append(data, newDirectEliminationResponse(listed))
	}

	return &DirectEliminationListOutput{Body: DirectEliminationListBody{
		Data:   data,
		Total:  total,
		Limit:  filter.Limit,
		Offset: filter.Offset,
	}}, nil
}

func (s *directEliminationService) UpdateDirectEliminationByID(
	ctx context.Context,
	input *DirectEliminationUpdateInput,
) (*DirectEliminationOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	edit, err := directEliminationEditFrom(input.Body)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.requireAdmin(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update direct elimination: %w", err))
	}
	if err := s.requireEventAdmin(ctx, *edit.EventID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update direct elimination: %w", err))
	}

	err = s.repo.UpdateDirectEliminationByID(ctx, id, edit)

	return s.afterUpdate(ctx, id, err, "direct elimination round has ended and can no longer be edited")
}

func directEliminationEditFrom(body DirectEliminationUpdateBody) (DirectEliminationEdit, error) {
	var edit DirectEliminationEdit

	if body.EventID != nil {
		eventID, err := utils.ParseUUID(*body.EventID, "event_id")
		if err != nil {
			return edit, err
		}
		edit.EventID = &eventID
	}

	if edit.EventID == nil {
		return edit, errs.Public("provide at least one field to update", errs.ErrInvalidInput)
	}

	return edit, nil
}

func (s *directEliminationService) DeleteDirectEliminationByID(
	ctx context.Context,
	input *DirectEliminationIDInput,
) (*struct{}, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.requireAdmin(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("delete direct elimination: %w", err))
	}

	if err := s.repo.DeleteDirectEliminationByID(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("delete direct elimination: %w", err))
	}

	return nil, nil
}

func (s *directEliminationService) StartDirectElimination(
	ctx context.Context,
	input *DirectEliminationIDInput,
) (*DirectEliminationOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.requireAdmin(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("start direct elimination: %w", err))
	}

	startedAt := time.Now().UTC()

	err = s.repo.TransitionDirectEliminationByID(ctx, id, DirectEliminationTransition{
		To:        DirectEliminationStatusActive,
		StartedAt: &startedAt,
		From:      []DirectEliminationStatus{DirectEliminationStatusUpcoming},
	})

	return s.afterUpdate(ctx, id, err, "only an upcoming direct elimination round can be started")
}

func (s *directEliminationService) CompleteDirectElimination(
	ctx context.Context,
	input *DirectEliminationIDInput,
) (*DirectEliminationOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := s.requireAdmin(ctx, id); err != nil {
		return nil, errs.HumaError(fmt.Errorf("complete direct elimination: %w", err))
	}

	completedAt := time.Now().UTC()

	err = s.repo.TransitionDirectEliminationByID(ctx, id, DirectEliminationTransition{
		To:          DirectEliminationStatusEnded,
		CompletedAt: &completedAt,
		From:        []DirectEliminationStatus{DirectEliminationStatusActive},
	})

	return s.afterUpdate(ctx, id, err, "only an active direct elimination round can be completed")
}

func (s *directEliminationService) afterUpdate(
	ctx context.Context,
	id uuid.UUID,
	err error,
	conflictMessage string,
) (*DirectEliminationOutput, error) {
	if err != nil {
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(fmt.Errorf("update direct elimination: %w",
				errs.Public(conflictMessage, err)))
		}

		return nil, errs.HumaError(fmt.Errorf("update direct elimination: %w", err))
	}

	de, err := s.repo.GetDirectEliminationByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get updated direct elimination: %w", err))
	}

	return &DirectEliminationOutput{Body: newDirectEliminationResponse(*de)}, nil
}
