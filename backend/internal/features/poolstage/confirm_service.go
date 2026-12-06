package poolstage

import (
	"context"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"
)

type ConfirmService interface {
	ConfirmPoolStage(ctx context.Context, input *PoolStageIDInput) (*PoolStageOutput, error)
}

type confirmService struct {
	repo        ConfirmRepository
	memberships tournamentuser.MembershipLookup
}

func NewConfirmService(repo ConfirmRepository, memberships tournamentuser.MembershipLookup) ConfirmService {
	return &confirmService{repo: repo, memberships: memberships}
}

func (s *confirmService) ConfirmPoolStage(ctx context.Context, input *PoolStageIDInput) (*PoolStageOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	// The role check runs before the lock, so a refused caller never holds it.
	tournamentID, err := s.repo.GetPoolStageTournamentID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("confirm pool stage: %w", err))
	}
	err = tournamentuser.RequireRole(ctx, s.memberships, tournamentID, tournamentuser.TournamentUserRoleAdmin)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("confirm pool stage: %w", err))
	}

	var confirmed *PoolStage
	err = s.repo.WithLockedPoolStage(ctx, id, func(repo ConfirmRepository, stage PoolStage) error {
		var err error
		confirmed, err = confirm(ctx, repo, stage)
		return err
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("confirm pool stage: %w", err))
	}

	return &PoolStageOutput{Body: newPoolStageResponse(*confirmed)}, nil
}

func confirm(ctx context.Context, repo ConfirmRepository, stage PoolStage) (*PoolStage, error) {
	if stage.Status == PoolStageStatusEnded {
		return &stage, nil
	}

	summary, err := repo.GetPoolStageBoutSummary(ctx, stage.ID)
	if err != nil {
		return nil, err
	}
	if summary.Pools == 0 {
		return nil, errs.Public("a pool stage needs at least one pool before its results can be confirmed", errs.ErrConflict)
	}
	if summary.EmptyPools > 0 {
		return nil, errs.Public("every pool needs at least one bout before its results can be confirmed", errs.ErrConflict)
	}
	if summary.OpenBouts > 0 {
		return nil, errs.Public("every bout must end before the pool results can be confirmed", errs.ErrConflict)
	}

	if err := repo.StampPoolsFromBouts(ctx, stage.ID); err != nil {
		return nil, err
	}
	if err := repo.EndPoolStageFromPools(ctx, stage.ID); err != nil {
		return nil, err
	}

	return repo.GetPoolStageByID(ctx, stage.ID)
}
