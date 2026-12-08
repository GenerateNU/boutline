package pool

import (
	"context"
	"fmt"

	"github.com/google/uuid"
)

type PoolSheetLoader interface {
	LoadPoolSheet(ctx context.Context, poolID uuid.UUID) (PoolSheetResponse, error)
}

type poolSheetLoader struct {
	repo PoolSheetRepository
}

func NewPoolSheetLoader(repo PoolSheetRepository) PoolSheetLoader {
	return &poolSheetLoader{repo: repo}
}

func (l *poolSheetLoader) LoadPoolSheet(ctx context.Context, poolID uuid.UUID) (PoolSheetResponse, error) {
	var sheet PoolSheetResponse
	err := l.repo.ReadSnapshot(ctx, func(repo PoolSheetRepository) error {
		row, err := repo.GetPoolSheetByID(ctx, poolID)
		if err != nil {
			return fmt.Errorf("get pool sheet: %w", err)
		}
		fencers, err := repo.ListPoolSheetFencers(ctx, []uuid.UUID{poolID})
		if err != nil {
			return fmt.Errorf("list pool sheet fencers: %w", err)
		}
		bouts, err := repo.ListPoolSheetBouts(ctx, []uuid.UUID{poolID})
		if err != nil {
			return fmt.Errorf("list pool sheet bouts: %w", err)
		}
		sheet = newPoolSheetResponse(*row, fencers, bouts)
		return nil
	})
	if err != nil {
		return PoolSheetResponse{}, err
	}

	return sheet, nil
}
