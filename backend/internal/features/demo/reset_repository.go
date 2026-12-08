package demo

import (
	"context"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const eventBoutsSQL = `SELECT id FROM bouts WHERE pool_id IN (
		SELECT p.id FROM pools p JOIN pool_stages ps ON ps.id = p.pool_stage_id WHERE ps.event_id = @event)
	OR direct_elimination_id IN (SELECT id FROM direct_eliminations WHERE event_id = @event)`

// Children go before the parents that restrict them: scorings, tableau entries, bouts, then
// the tableau, the pool stage (its pools cascade) and the fencers.
var resetDeletes = []string{
	`DELETE FROM scorings WHERE bout_id IN (` + eventBoutsSQL + `)`,
	`DELETE FROM direct_elimination_entries
		WHERE direct_elimination_id IN (SELECT id FROM direct_eliminations WHERE event_id = @event)
		OR competitor_id IN (SELECT id FROM competitors WHERE event_id = @event)`,
	`DELETE FROM bouts WHERE id IN (` + eventBoutsSQL + `)`,
	`DELETE FROM direct_eliminations WHERE event_id = @event`,
	`DELETE FROM pool_stages WHERE event_id = @event`,
	`DELETE FROM competitors WHERE event_id = @event`,
}

func (r *demoTournamentRepository) ResetScenario(ctx context.Context, plan ScenarioPlan) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Locks the demo so two resets run one after the other.
		var locked []uuid.UUID
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Table("demo_tournaments").
			Where("tournament_id = ?", plan.Tournament.ID).Pluck("tournament_id", &locked).Error
		if err != nil {
			return fmt.Errorf("lock demo tournament: %w", err)
		}
		if len(locked) == 0 {
			return fmt.Errorf("lock demo tournament: %w", errs.ErrNotFound)
		}

		for _, statement := range resetDeletes {
			if err := tx.Exec(statement, map[string]any{"event": plan.Event.ID}).Error; err != nil {
				return fmt.Errorf("clear demo event: %w", err)
			}
		}
		if err := rewriteDemoHeader(tx, plan); err != nil {
			return err
		}
		if err := insertPlanRows(ctx, tx, plan); err != nil {
			return err
		}

		if err := tx.Model(&DemoTournament{}).Where("tournament_id = ?", plan.Tournament.ID).Update("scenario", plan.Scenario).Error; err != nil {
			return fmt.Errorf("update demo tournament: %w", err)
		}

		return nil
	})
}

// rewriteDemoHeader moves the tournament and event to the plan's status and times and makes sure the referee is staff.
func rewriteDemoHeader(tx *gorm.DB, plan ScenarioPlan) error {
	t, e := plan.Tournament, plan.Event
	err := tx.Table("tournaments").Where("id = ?", t.ID).Updates(map[string]any{
		"name": t.Name, "status": t.Status, "start_time": t.StartTime, "started_at": t.StartedAt,
		"completed_at": nil, "updated_at": t.UpdatedAt,
	}).Error
	if err != nil {
		return fmt.Errorf("update tournament: %w", err)
	}

	err = tx.Table("events").Where("id = ?", e.ID).Updates(map[string]any{
		"status": e.Status, "start_time": e.StartTime, "started_at": e.StartedAt,
		"completed_at": nil, "updated_at": e.UpdatedAt,
	}).Error
	if err != nil {
		return fmt.Errorf("update event: %w", err)
	}

	referee := tournamentuser.TournamentUser{
		UserID: plan.RefereeID, TournamentID: t.ID, Role: tournamentuser.TournamentUserRoleReferee,
		CreatedAt: t.UpdatedAt, UpdatedAt: t.UpdatedAt,
	}
	if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&referee).Error; err != nil {
		return fmt.Errorf("insert referee membership: %w", err)
	}

	return nil
}
