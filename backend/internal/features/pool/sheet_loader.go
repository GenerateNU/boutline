package pool

import (
	"context"
	"fmt"

	"boutline/internal/errs"

	"github.com/google/uuid"
)

// PoolSheetLoader returns the sheets of the named pools in the order given.
type PoolSheetLoader interface {
	LoadPoolSheets(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetResponse, error)
}

type poolSheetLoader struct {
	repo PoolSheetRepository
}

func NewPoolSheetLoader(repo PoolSheetRepository) PoolSheetLoader {
	return &poolSheetLoader{repo: repo}
}

func (l *poolSheetLoader) LoadPoolSheets(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetResponse, error) {
	if len(poolIDs) == 0 {
		return []PoolSheetResponse{}, nil
	}

	var sheets []PoolSheetResponse
	err := l.repo.ReadSnapshot(ctx, func(repo PoolSheetRepository) error {
		rows, err := repo.ListPoolSheetsByIDs(ctx, poolIDs)
		if err != nil {
			return fmt.Errorf("list pool sheets: %w", err)
		}
		fencers, err := repo.ListPoolSheetFencers(ctx, poolIDs)
		if err != nil {
			return fmt.Errorf("list pool sheet fencers: %w", err)
		}
		bouts, err := repo.ListPoolSheetBouts(ctx, poolIDs)
		if err != nil {
			return fmt.Errorf("list pool sheet bouts: %w", err)
		}

		rowByID := make(map[uuid.UUID]PoolSheetPoolRow, len(rows))
		for _, row := range rows {
			rowByID[row.ID] = row
		}
		fencersByPool := make(map[uuid.UUID][]PoolSheetFencerRow, len(rows))
		for _, fencer := range fencers {
			fencersByPool[fencer.PoolID] = append(fencersByPool[fencer.PoolID], fencer)
		}
		boutsByPool := make(map[uuid.UUID][]PoolSheetBoutRow, len(rows))
		for _, bout := range bouts {
			boutsByPool[bout.PoolID] = append(boutsByPool[bout.PoolID], bout)
		}

		sheets = make([]PoolSheetResponse, 0, len(poolIDs))
		for _, id := range poolIDs {
			row, ok := rowByID[id]
			if !ok {
				return fmt.Errorf("get pool sheet %s: %w", id, errs.ErrNotFound)
			}
			sheets = append(sheets, newPoolSheetResponse(row, fencersByPool[id], boutsByPool[id]))
		}

		return nil
	})
	if err != nil {
		return nil, err
	}

	return sheets, nil
}
