package eventresult

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

type PoolStageResultService interface {
	ListPoolStageResults(ctx context.Context, input *PoolStageResultListInput) (*PoolStageResultListOutput, error)
}

type poolStageResultService struct {
	repo       EventResultRepository
	events     EventLookup
	visibility tournamentuser.VisibilityLookup
}

func NewPoolStageResultService(
	repo EventResultRepository,
	events EventLookup,
	visibility tournamentuser.VisibilityLookup,
) PoolStageResultService {
	return &poolStageResultService{repo: repo, events: events, visibility: visibility}
}

func (s *poolStageResultService) ListPoolStageResults(
	ctx context.Context,
	input *PoolStageResultListInput,
) (*PoolStageResultListOutput, error) {
	eventID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	term := strings.TrimSpace(input.Query)

	ev, err := s.events.GetEventByID(ctx, eventID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get event: %w", err))
	}
	if err := tournamentuser.RequireVisible(ctx, s.visibility, ev.TournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("list results: %w", err))
	}

	stageID, rows, err := s.rankLatestPoolStage(ctx, eventID)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	options := poolStageResultOptions(rows)

	var matches map[uuid.UUID]struct{}
	if term != "" {
		matches, err = s.matchingFencers(ctx, stageID, term)
		if err != nil {
			return nil, errs.HumaError(err)
		}
	}
	rows = filterPoolStageResults(rows, PoolStageResultFilter{
		Status: PoolStageResultStatus(input.Status), Pool: input.Pool,
	}, matches)

	data := make([]PoolStageResultResponse, 0, len(rows))
	for _, row := range rows {
		data = append(data, newPoolStageResultResponse(row))
	}

	return &PoolStageResultListOutput{Body: PoolStageResultListBody{Data: data, Options: options}}, nil
}

// Unlike the final classification, this ranks a pool stage that is still running.
// An event without a pool stage has no results rather than a missing resource.
// Also returns the stage id (uuid.Nil if none).
func (s *poolStageResultService) rankLatestPoolStage(
	ctx context.Context,
	eventID uuid.UUID,
) (uuid.UUID, []PoolStageResultRow, error) {
	stage, err := s.repo.GetLatestPoolStage(ctx, eventID)
	if errors.Is(err, errs.ErrNotFound) {
		return uuid.Nil, nil, nil
	}
	if err != nil {
		return uuid.Nil, nil, fmt.Errorf("get pool stage: %w", err)
	}

	fencers, err := s.repo.ListPoolStageResultFencers(ctx, stage.ID)
	if err != nil {
		return uuid.Nil, nil, fmt.Errorf("list pool stage fencers: %w", err)
	}
	bouts, err := s.repo.ListPoolStageBouts(ctx, stage.ID)
	if err != nil {
		return uuid.Nil, nil, fmt.Errorf("list pool stage bouts: %w", err)
	}
	entrants, err := s.listTableauEntrants(ctx, eventID)
	if err != nil {
		return uuid.Nil, nil, err
	}

	return stage.ID, rankPoolStageResults(fencers, bouts, entrants), nil
}

func (s *poolStageResultService) listTableauEntrants(
	ctx context.Context,
	eventID uuid.UUID,
) ([]directelimination.DirectEliminationEntrant, error) {
	elimination, err := s.repo.GetLatestDirectElimination(ctx, eventID)
	if errors.Is(err, errs.ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get direct elimination: %w", err)
	}

	entrants, err := s.repo.ListDirectEliminationEntrants(ctx, elimination.ID)
	if err != nil {
		return nil, fmt.Errorf("list direct elimination entrants: %w", err)
	}

	return entrants, nil
}

// Fuzzy name/club matches live in SQL (pg_trgm); the rest of the filtering stays in Go.
func (s *poolStageResultService) matchingFencers(ctx context.Context, stageID uuid.UUID, term string) (map[uuid.UUID]struct{}, error) {
	if stageID == uuid.Nil {
		return map[uuid.UUID]struct{}{}, nil
	}

	ids, err := s.repo.ListPoolStageCompetitorIDsMatching(ctx, stageID, term)
	if err != nil {
		return nil, fmt.Errorf("match pool stage fencers: %w", err)
	}

	matches := make(map[uuid.UUID]struct{}, len(ids))
	for _, id := range ids {
		matches[id] = struct{}{}
	}

	return matches, nil
}
