package test

import (
	"context"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
)

var _ poolstage.ConfirmRepository = (*FakeConfirmRepository)(nil)

type FakeConfirmRepository struct {
	PoolStages map[uuid.UUID]poolstage.PoolStage
	Summaries  map[uuid.UUID]poolstage.PoolStageBoutSummary
}

func NewFakeConfirmRepository(seed ...poolstage.PoolStage) *FakeConfirmRepository {
	stages := make(map[uuid.UUID]poolstage.PoolStage, len(seed))
	for _, seeded := range seed {
		stages[seeded.ID] = seeded
	}

	return &FakeConfirmRepository{
		PoolStages: stages,
		Summaries:  map[uuid.UUID]poolstage.PoolStageBoutSummary{},
	}
}

func (f *FakeConfirmRepository) GetPoolStageTournamentID(_ context.Context, id uuid.UUID) (uuid.UUID, error) {
	if _, ok := f.PoolStages[id]; !ok {
		return uuid.Nil, fmt.Errorf("select pool stage %s tournament: %w", id, errs.ErrNotFound)
	}

	return TestTournamentID, nil
}

func (f *FakeConfirmRepository) WithLockedPoolStage(
	_ context.Context,
	id uuid.UUID,
	fn func(repo poolstage.ConfirmRepository, stage poolstage.PoolStage) error,
) error {
	stage, ok := f.PoolStages[id]
	if !ok {
		return fmt.Errorf("lock pool stage %s: %w", id, errs.ErrNotFound)
	}

	return fn(f, stage)
}

func (f *FakeConfirmRepository) GetPoolStageBoutSummary(
	_ context.Context,
	id uuid.UUID,
) (poolstage.PoolStageBoutSummary, error) {
	return f.Summaries[id], nil
}

func (f *FakeConfirmRepository) StampPoolsFromBouts(_ context.Context, _ uuid.UUID) error {
	return nil
}

func (f *FakeConfirmRepository) EndPoolStageFromPools(_ context.Context, id uuid.UUID) error {
	stage := f.PoolStages[id]
	stage.Status = poolstage.PoolStageStatusEnded
	f.PoolStages[id] = stage

	return nil
}

func (f *FakeConfirmRepository) GetPoolStageByID(_ context.Context, id uuid.UUID) (*poolstage.PoolStage, error) {
	stage, ok := f.PoolStages[id]
	if !ok {
		return nil, fmt.Errorf("select pool stage %s: %w", id, errs.ErrNotFound)
	}

	return &stage, nil
}
