package test

import (
	"context"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/scoring"

	"github.com/google/uuid"
)

var _ scoring.OvertimeRepository = (*FakeOvertimeRepository)(nil)

// FakeOvertimeRepository writes into the same bouts the service reloads from and
// sums the live scores of the scoring repository, like the SQL it stands for.
type FakeOvertimeRepository struct {
	Bouts  *FakeBoutLookup
	Scores *FakeScoringRepository
}

func (f *FakeOvertimeRepository) StartOvertime(
	ctx context.Context,
	boutID uuid.UUID,
	decide func(scoring.OvertimeState) (*scoring.OvertimeStart, error),
) error {
	match, ok := f.Bouts.Bouts[boutID]
	if !ok {
		return fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
	}
	totals, err := f.Scores.SumLiveScores(ctx, boutID)
	if err != nil {
		return err
	}

	start, err := decide(scoring.OvertimeState{
		Bout:   match,
		Scores: [2]int{totals[match.Competitor1ID], totals[match.Competitor2ID]},
	})
	if err != nil || start == nil {
		return err
	}

	match.AdvantageCompetitorID = &start.AdvantageCompetitorID
	match.OvertimeStartedAt = &start.StartedAt
	match.ClockElapsedMs = 0
	match.ClockRecordedAt = nil
	f.Bouts.Bouts[boutID] = match

	return nil
}
