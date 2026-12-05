package competitor

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"slices"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	competitorNotFoundMessage = "competitor not found"
	eventNotFoundMessage      = "event not found"
)

// failureMessage is what a client may read about a failed item; anything
// unrecognised is logged and reduced to a generic message.
func failureMessage(ctx context.Context, err error) string {
	if errs.StatusFor(err) == http.StatusInternalServerError {
		slog.ErrorContext(ctx, "batch competitor item", "err", err)
	}
	return errs.ClientMessage(err)
}

// requireBatchAdmin parses the tournament id and requires the caller to be its admin.
func (s *competitorService) requireBatchAdmin(ctx context.Context, rawTournamentID string) (uuid.UUID, error) {
	tournamentID, err := utils.ParseUUID(rawTournamentID, "tournament id")
	if err != nil {
		return uuid.Nil, err
	}
	err = tournamentuser.RequireRole(ctx, s.memberships, tournamentID, tournamentuser.TournamentUserRoleAdmin)
	return tournamentID, err
}

// splitFoundIDs parses the requested ids and returns the ones that exist in the
// tournament, with a failure for each requested id that does not.
func (s *competitorService) splitFoundIDs(
	ctx context.Context,
	tournamentID uuid.UUID,
	rawIDs []string,
) ([]uuid.UUID, []CompetitorIDFailure, error) {
	requested := make([]uuid.UUID, 0, len(rawIDs))
	for _, raw := range rawIDs {
		id, err := utils.ParseUUID(raw, "competitor id")
		if err != nil {
			return nil, nil, err
		}
		requested = append(requested, id)
	}

	found, err := s.repo.ListCompetitorIDsInTournament(ctx, tournamentID, requested)
	if err != nil {
		return nil, nil, fmt.Errorf("list competitors in tournament: %w", err)
	}

	foundInOrder := make([]uuid.UUID, 0, len(found))
	failed := make([]CompetitorIDFailure, 0)
	for _, id := range requested {
		if slices.Contains(found, id) {
			foundInOrder = append(foundInOrder, id)
			continue
		}
		failed = append(failed, CompetitorIDFailure{ID: id.String(), Message: competitorNotFoundMessage})
	}
	return foundInOrder, failed, nil
}

func (s *competitorService) CheckInCompetitors(
	ctx context.Context,
	input *CompetitorCheckInBatchInput,
) (*CompetitorIDBatchOutput, error) {
	tournamentID, err := s.requireBatchAdmin(ctx, input.Body.TournamentID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("check in competitors: %w", err))
	}
	found, failed, err := s.splitFoundIDs(ctx, tournamentID, input.Body.IDs)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	succeeded := make([]string, 0, len(found))
	if len(found) > 0 {
		checkedInAt := time.Time{}
		if input.Body.CheckedIn {
			checkedInAt = time.Now().UTC()
		}
		if err := s.repo.SetCompetitorsCheckedInAt(ctx, found, checkedInAt); err != nil {
			return nil, errs.HumaError(err)
		}
		for _, id := range found {
			succeeded = append(succeeded, id.String())
		}
	}
	return &CompetitorIDBatchOutput{Body: CompetitorIDBatchResult{Succeeded: succeeded, Failed: failed}}, nil
}

func (s *competitorService) DeleteCompetitors(
	ctx context.Context,
	input *CompetitorDeleteBatchInput,
) (*CompetitorIDBatchOutput, error) {
	tournamentID, err := s.requireBatchAdmin(ctx, input.Body.TournamentID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("delete competitors: %w", err))
	}
	found, failed, err := s.splitFoundIDs(ctx, tournamentID, input.Body.IDs)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	succeeded := make([]string, 0, len(found))
	for _, id := range found {
		err := s.repo.DeleteCompetitor(ctx, id)
		if err == nil {
			succeeded = append(succeeded, id.String())
			continue
		}
		failed = append(failed, CompetitorIDFailure{ID: id.String(), Message: deleteFailureMessage(ctx, err)})
	}
	return &CompetitorIDBatchOutput{Body: CompetitorIDBatchResult{Succeeded: succeeded, Failed: failed}}, nil
}

func deleteFailureMessage(ctx context.Context, err error) string {
	switch {
	case errors.Is(err, errs.ErrConflict):
		return fencedCompetitorMessage
	case errors.Is(err, errs.ErrNotFound):
		return competitorNotFoundMessage
	default:
		return failureMessage(ctx, err)
	}
}

func (s *competitorService) CreateCompetitors(
	ctx context.Context,
	input *CompetitorCreateBatchInput,
) (*CompetitorCreateBatchOutput, error) {
	tournamentID, err := s.requireBatchAdmin(ctx, input.Body.TournamentID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("create competitors: %w", err))
	}

	showMemberNumber := memberNumberVisible(ctx)
	eventInTournament := make(map[uuid.UUID]bool)
	created := make([]CompetitorResponse, 0, len(input.Body.Competitors))
	failed := make([]CompetitorIndexFailure, 0)
	for index, body := range input.Body.Competitors {
		competitor, err := s.createBatchItem(ctx, tournamentID, body, eventInTournament)
		if err != nil {
			failed = append(failed, CompetitorIndexFailure{Index: index, Message: failureMessage(ctx, err)})
			continue
		}
		created = append(created, newCompetitorResponse(*competitor, showMemberNumber))
	}
	return &CompetitorCreateBatchOutput{Body: CompetitorCreateBatchResult{Created: created, Failed: failed}}, nil
}

func (s *competitorService) createBatchItem(
	ctx context.Context,
	tournamentID uuid.UUID,
	body CompetitorCreateBody,
	eventInTournament map[uuid.UUID]bool,
) (*Competitor, error) {
	competitor, err := competitorFromCreate(body)
	if err != nil {
		return nil, err
	}

	inTournament, cached := eventInTournament[competitor.EventID]
	if !cached {
		owningEvent, err := s.events.GetEventByID(ctx, competitor.EventID)
		if err != nil && !errors.Is(err, errs.ErrNotFound) {
			return nil, fmt.Errorf("get event: %w", err)
		}
		inTournament = err == nil && owningEvent.TournamentID == tournamentID
		eventInTournament[competitor.EventID] = inTournament
	}
	if !inTournament {
		return nil, errs.Public(eventNotFoundMessage, errs.ErrNotFound)
	}

	competitor.TournamentID = tournamentID
	if callerID, ok := session.UserIDFrom(ctx); ok {
		competitor.UserID = &callerID
	}
	if err := s.repo.CreateCompetitor(ctx, competitor); err != nil {
		return nil, err
	}
	if competitor.MemberNumber != nil {
		competitor.AthleteID = s.linkAthlete(ctx, competitor.ID, *competitor.MemberNumber)
	}
	return competitor, nil
}
