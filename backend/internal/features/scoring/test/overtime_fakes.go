package test

import (
	"context"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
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

func (f *FakeOvertimeRepository) StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error {
	match, ok := f.Bouts.Bouts[boutID]
	if !ok {
		return fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
	}
	if match.OvertimeStartedAt != nil {
		return nil
	}
	totals, err := f.Scores.SumLiveScores(ctx, boutID)
	if err != nil {
		return err
	}
	if match.Status != bout.BoutStatusActive || totals[match.Competitor1ID] != totals[match.Competitor2ID] {
		return fmt.Errorf("bout %s is not active and tied: %w", boutID, errs.ErrConflict)
	}

	match.AdvantageCompetitorID = &advantageID
	match.OvertimeStartedAt = &startedAt
	match.ClockElapsedMs = 0
	match.ClockRecordedAt = nil
	f.Bouts.Bouts[boutID] = match

	return nil
}
