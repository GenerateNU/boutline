package scoring

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/event"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

func (s *scoringService) CreateDoubleTouch(ctx context.Context, input *DoubleTouchInput) (*ScoringListOutput, error) {
	createdBy, err := utils.ParseUUID(input.Body.CreatedBy, "created_by")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	boutID, err := utils.ParseUUID(input.Body.BoutID, "bout_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	match, err := s.requireAssignedReferee(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("create double touch: %w", err))
	}
	if match.Status != bout.BoutStatusActive {
		return nil, errs.HumaError(errBoutNotActivePublic)
	}

	if match.OvertimeStartedAt != nil {
		return nil, errs.HumaError(errDoubleInOvertimePublic)
	}

	weapon, err := s.repo.GetBoutWeapon(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("create double touch: %w", err))
	}
	if weapon == nil || *weapon != event.EventWeaponEpee {
		return nil, errs.HumaError(errs.Public("a double touch is only allowed in épée", errs.ErrInvalidInput))
	}

	live, err := s.repo.SumLiveScores(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("create double touch: %w", err))
	}
	matchPoint := match.PointsToWin - 1
	if live[match.Competitor1ID] == matchPoint && live[match.Competitor2ID] == matchPoint {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("a double touch at %d-%d is annulled: both fencers can't win", matchPoint, matchPoint),
			errs.ErrConflict))
	}

	// One shared timestamp keeps the pair adjacent in the newest-first history.
	now := time.Now().UTC()
	pairID := uuid.New()
	pair := make([]Scoring, 0, 2)
	for _, competitorID := range []uuid.UUID{match.Competitor1ID, match.Competitor2ID} {
		pair = append(pair, Scoring{
			CreatedBy: createdBy, Kind: ScoringKindDouble, Points: 1,
			CompetitorID: competitorID, PairID: &pairID, BoutID: boutID, CreatedAt: now,
		})
	}
	if err := s.repo.CreateDoubleTouch(ctx, pair); err != nil {
		if errors.Is(err, errBoutNotActive) {
			return nil, errs.HumaError(errBoutNotActivePublic)
		}
		if errors.Is(err, errDoubleInOvertime) {
			return nil, errs.HumaError(errDoubleInOvertimePublic)
		}
		return nil, errs.HumaError(fmt.Errorf("create double touch: %w", err))
	}

	return &ScoringListOutput{Body: createdScoringsBody(pair)}, nil
}
