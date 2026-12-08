package demo

import (
	"context"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/tournament"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type DemoRepository interface {
	// GetUserIDByEmail wraps errs.ErrNotFound when no account has the email.
	GetUserIDByEmail(ctx context.Context, email string) (uuid.UUID, error)
	// CreateScenario writes every row of the plan or none, wrapping errs.ErrDuplicate on a taken join code.
	CreateScenario(ctx context.Context, plan ScenarioPlan) error
}

type demoRepository struct {
	db *gorm.DB
}

func NewDemoRepository(db *gorm.DB) DemoRepository {
	return &demoRepository{db: db}
}

func (r *demoRepository) GetUserIDByEmail(ctx context.Context, email string) (uuid.UUID, error) {
	var ids []uuid.UUID
	err := r.db.WithContext(ctx).Table("users").Where("email = ?", email).Limit(1).Pluck("id", &ids).Error
	if err != nil {
		return uuid.Nil, fmt.Errorf("select user by email: %w", err)
	}
	if len(ids) == 0 {
		return uuid.Nil, fmt.Errorf("select user by email: %w", errs.ErrNotFound)
	}

	return ids[0], nil
}

func (r *demoRepository) CreateScenario(ctx context.Context, plan ScenarioPlan) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// First, so a taken join code fails before anything else is written.
		if err := tournament.NewTournamentRepository(tx).CreateTournament(ctx, &plan.Tournament); err != nil {
			return err
		}

		if err := insert(tx, "event", &plan.Event); err != nil {
			return err
		}
		demoRow := DemoTournament{TournamentID: plan.Tournament.ID, EventID: plan.Event.ID, RefereeID: plan.RefereeID, Scenario: plan.Scenario}
		if err := insert(tx, "demo tournament", &demoRow); err != nil {
			return err
		}

		return insertPlanRows(ctx, tx, plan)
	})
}

// insertPlanRows writes everything below the event, then confirms the pool stage if the plan asks.
func insertPlanRows(ctx context.Context, tx *gorm.DB, plan ScenarioPlan) error {
	steps := []func() error{
		func() error { return insertRows(tx, "competitors", plan.Competitors) },
		func() error { return insertIf(tx, "pool stage", plan.PoolStage) },
		func() error { return insertRows(tx, "pools", plan.Pools) },
		func() error { return insertIf(tx, "direct elimination", plan.DirectElimination) },
		func() error { return insertRows(tx, "direct elimination entries", plan.Entries) },
		func() error { return insertRows(tx, "bouts", plan.Bouts) },
		func() error { return insertRows(tx, "scorings", plan.Scorings) },
	}
	for _, step := range steps {
		if err := step(); err != nil {
			return err
		}
	}
	// Fully fenced pools complete, as live play completes them.
	progress := pool.NewProgressRepository(tx)
	for _, p := range plan.Pools {
		if err := progress.CompletePool(ctx, p.ID); err != nil {
			return err
		}
	}

	if plan.ConfirmPoolStage {
		return confirmPoolStage(ctx, tx, plan.PoolStage.ID)
	}

	return nil
}

// confirmPoolStage stamps the pools from their ended bouts and ends the stage, as the confirm endpoint does.
func confirmPoolStage(ctx context.Context, tx *gorm.DB, id uuid.UUID) error {
	confirm := poolstage.NewConfirmRepository(tx)
	if err := confirm.StampPoolsFromBouts(ctx, id); err != nil {
		return err
	}

	return confirm.EndPoolStageFromPools(ctx, id)
}

func insert(tx *gorm.DB, what string, row any) error {
	if err := tx.Create(row).Error; err != nil {
		return fmt.Errorf("insert %s: %w", what, err)
	}

	return nil
}

func insertIf[T any](tx *gorm.DB, what string, row *T) error {
	if row == nil {
		return nil
	}

	return insert(tx, what, row)
}

func insertRows[T any](tx *gorm.DB, what string, rows []T) error {
	if len(rows) == 0 {
		return nil
	}

	return insert(tx, what, &rows)
}
