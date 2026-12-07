package scoring

import (
	"context"
	"fmt"
	"math/rand/v2"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"
)

type OvertimeService interface {
	StartOvertime(ctx context.Context, input *OvertimeInput) (*OvertimeOutput, error)
}

type overtimeService struct {
	repo        OvertimeRepository
	bouts       BoutLookup
	memberships tournamentuser.MembershipLookup
	newRNG      func() *rand.Rand
}

// newRNG is a factory because a *rand.Rand isn't safe for concurrent use.
func NewOvertimeService(
	repo OvertimeRepository,
	bouts BoutLookup,
	memberships tournamentuser.MembershipLookup,
	newRNG func() *rand.Rand,
) OvertimeService {
	return &overtimeService{repo: repo, bouts: bouts, memberships: memberships, newRNG: newRNG}
}

func (s *overtimeService) StartOvertime(ctx context.Context, input *OvertimeInput) (*OvertimeOutput, error) {
	boutID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if _, err := loadAssignedBout(ctx, s.bouts, s.memberships, boutID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("start overtime: %w", err))
	}

	if err := s.repo.StartOvertime(ctx, boutID, decideOvertime(s.newRNG, time.Now().UTC())); err != nil {
		return nil, errs.HumaError(err)
	}

	match, err := s.bouts.GetBoutByID(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get bout: %w", err))
	}

	return &OvertimeOutput{Body: bout.NewBoutResponse(*match)}, nil
}

// decideOvertime holds the rules for starting overtime. Starting again is a no-op, so
// repeating the request returns the advantage already drawn.
func decideOvertime(newRNG func() *rand.Rand, now time.Time) func(OvertimeState) (*OvertimeStart, error) {
	return func(state OvertimeState) (*OvertimeStart, error) {
		match := state.Bout
		switch {
		case match.OvertimeStartedAt != nil:
			return nil, nil
		case match.Status != bout.BoutStatusActive:
			return nil, errs.Public("overtime can only start while the bout is active", errs.ErrConflict)
		case match.RefereeMode != nil && *match.RefereeMode == bout.RefereeModeResult:
			return nil, errs.Public("a bout entered as a final score has no overtime", errs.ErrConflict)
		case state.Scores[0] != state.Scores[1]:
			return nil, errs.Public("overtime is only for a tied score", errs.ErrConflict)
		case match.RefereeMode != nil && *match.RefereeMode == bout.RefereeModeTimed &&
			match.ClockElapsedMs < match.ClockLimitMs():
			return nil, errs.Public("overtime starts once the bout's time has run out", errs.ErrConflict)
		}

		advantage := match.Competitor1ID
		if newRNG().IntN(2) == 1 {
			advantage = match.Competitor2ID
		}

		return &OvertimeStart{AdvantageCompetitorID: advantage, StartedAt: now}, nil
	}
}
