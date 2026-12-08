package scoring

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/tournament"
	"boutline/internal/session"
	"boutline/internal/utils"
)

// RecordBoutResult records a bout that was fenced off the app: it ends the bout and
// stores each side's final score as one scoring row.
func (s *scoringService) RecordBoutResult(ctx context.Context, input *BoutResultInput) (*ScoringListOutput, error) {
	boutID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	match, err := s.requireAssignedReferee(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("record bout result: %w", err))
	}
	if match.Status == bout.BoutStatusEnded {
		return nil, errs.HumaError(errs.Public("the bout has already ended", errs.ErrConflict))
	}
	status, err := s.repo.GetBoutTournamentStatus(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("record bout result: %w", err))
	}
	if status != tournament.TournamentStatusActive {
		return nil, errs.HumaError(errs.Public("results can only be recorded in an active tournament", errs.ErrConflict))
	}
	if err := validateFinalScore(input.Body, match.PointsToWin); err != nil {
		return nil, errs.HumaError(err)
	}

	caller, _ := session.UserIDFrom(ctx) // requireAssignedReferee already refused a missing caller
	scores := make([]Scoring, 0, 2)
	if input.Body.Competitor1Score > 0 {
		scores = append(scores, Scoring{Kind: ScoringKindTouch, Points: input.Body.Competitor1Score,
			CompetitorID: match.Competitor1ID, BoutID: boutID, CreatedBy: caller})
	}
	if input.Body.Competitor2Score > 0 {
		scores = append(scores, Scoring{Kind: ScoringKindTouch, Points: input.Body.Competitor2Score,
			CompetitorID: match.Competitor2ID, BoutID: boutID, CreatedBy: caller})
	}

	if err := s.repo.RecordBoutResult(ctx, boutID, scores, time.Now().UTC(), directelimination.AdvanceWinner); err != nil {
		if errors.Is(err, errs.ErrConflict) && !directelimination.IsAdvanceRefused(err) {
			err = errs.Public("the bout already has touches or has ended; finish it on the referee screen", err)
		}
		return nil, errs.HumaError(fmt.Errorf("record bout result: %w", err))
	}

	return &ScoringListOutput{Body: createdScoringsBody(scores)}, nil
}

// A bout ends with a winner: nobody past the target, and no tie, since a tie at time
// goes to priority and the deciding touch is part of the score.
func validateFinalScore(body BoutResultBody, pointsToWin int) error {
	if body.Competitor1Score > pointsToWin || body.Competitor2Score > pointsToWin {
		return errs.Public(fmt.Sprintf("a score can't be more than the bout's %d", pointsToWin), errs.ErrInvalidInput)
	}
	if body.Competitor1Score == body.Competitor2Score {
		return errs.Public("a bout can't end tied", errs.ErrInvalidInput)
	}

	return nil
}
