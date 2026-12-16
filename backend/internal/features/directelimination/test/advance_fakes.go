package test

import (
	"context"
	"time"

	"boutline/internal/features/directelimination"

	"github.com/google/uuid"
)

var _ directelimination.AdvanceRepository = (*FakeAdvanceRepository)(nil)

// FakeAdvanceRepository holds one tableau. Its reads return the fields as set, and its
// writes record what an advance did.
type FakeAdvanceRepository struct {
	Placement  *directelimination.TableauPlacement
	Feeders    []directelimination.FeederBout
	Seeds      []uuid.UUID
	FinalEnded bool

	Seated           []directelimination.DrawBout
	CompletedAt      *time.Time
	EventCompletedAt *time.Time
}

func (f *FakeAdvanceRepository) LockBoutTableau(context.Context, uuid.UUID) (*directelimination.TableauPlacement, error) {
	return f.Placement, nil
}

func (f *FakeAdvanceRepository) ListFeederBouts(
	context.Context,
	uuid.UUID,
	int,
	int,
) ([]directelimination.FeederBout, error) {
	return f.Feeders, nil
}

func (f *FakeAdvanceRepository) ListSeeds(context.Context, uuid.UUID) ([]uuid.UUID, error) {
	return f.Seeds, nil
}

func (f *FakeAdvanceRepository) HasEndedFinal(context.Context, uuid.UUID) (bool, error) {
	return f.FinalEnded, nil
}

func (f *FakeAdvanceRepository) CreateTableauBout(_ context.Context, bout directelimination.DrawBout) error {
	f.Seated = append(f.Seated, bout)
	return nil
}

func (f *FakeAdvanceRepository) CompleteDirectElimination(_ context.Context, _ uuid.UUID, at time.Time) error {
	f.CompletedAt = &at
	return nil
}

func (f *FakeAdvanceRepository) EndEvent(_ context.Context, _ uuid.UUID, at time.Time) error {
	f.EventCompletedAt = &at
	return nil
}
