package scoring

import (
	"context"
	"errors"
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
}

func NewOvertimeService(repo OvertimeRepository, bouts BoutLookup, memberships tournamentuser.MembershipLookup) OvertimeService {
	return &overtimeService{repo: repo, bouts: bouts, memberships: memberships}
}

func (s *overtimeService) StartOvertime(ctx context.Context, input *OvertimeInput) (*OvertimeOutput, error) {
	boutID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	match, err := loadAssignedBout(ctx, s.bouts, s.memberships, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("start overtime: %w", err))
	}
	// A repeated request returns the advantage already drawn.
	if match.OvertimeStartedAt != nil {
		return &OvertimeOutput{Body: bout.NewBoutResponse(*match)}, nil
	}
	if err := overtimeRefusal(match); err != nil {
		return nil, errs.HumaError(err)
	}

	advantage := match.Competitor1ID
	if rand.IntN(2) == 1 {
		advantage = match.Competitor2ID
	}
	if err := s.repo.StartOvertime(ctx, boutID, advantage, time.Now().UTC()); err != nil {
		if errors.Is(err, errs.ErrConflict) {
			err = errs.Public("overtime is only for a tied score", err)
		}
		return nil, errs.HumaError(err)
	}

	match, err = s.bouts.GetBoutByID(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get bout: %w", err))
	}

	return &OvertimeOutput{Body: bout.NewBoutResponse(*match)}, nil
}

func overtimeRefusal(match *bout.Bout) error {
	switch {
	case match.Status != bout.BoutStatusActive:
		return errs.Public("overtime can only start while the bout is active", errs.ErrConflict)
	case match.RefereeMode != nil && *match.RefereeMode == bout.RefereeModeResult:
		return errs.Public("a bout entered as a final score has no overtime", errs.ErrConflict)
	case match.RefereeMode != nil && *match.RefereeMode == bout.RefereeModeTimed &&
		match.ClockElapsedMs < match.ClockLimitMs():
		return errs.Public("overtime starts once the bout's time has run out", errs.ErrConflict)
	}

	return nil
}
