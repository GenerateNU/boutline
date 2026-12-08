package demo

import (
	"context"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// DemoTournamentRow is a demo as one of its staff sees it.
type DemoTournamentRow struct {
	TournamentID uuid.UUID
	EventID      uuid.UUID
	Code         string
	Name         string
	RefereeID    uuid.UUID
	RefereeEmail string
	// Role is the caller's role in the tournament.
	Role      tournamentuser.TournamentUserRole
	CreatedAt time.Time
}

type DemoTournamentRepository interface {
	// ListDemoTournaments returns the demos the user is staff on, newest first, and how many there are in all.
	ListDemoTournaments(ctx context.Context, userID uuid.UUID, limit, offset int) ([]DemoTournamentRow, int64, error)
	// GetDemoTournament wraps errs.ErrNotFound when the tournament is not a demo or the user is not its staff.
	GetDemoTournament(ctx context.Context, tournamentID, userID uuid.UUID) (DemoTournamentRow, error)
	GetStorySnapshot(ctx context.Context, row DemoTournamentRow) (StorySnapshot, error)
	// ResetScenario replaces the demo event's rows with the plan's, all or nothing.
	ResetScenario(ctx context.Context, plan ScenarioPlan) error
}

type demoTournamentRepository struct {
	db *gorm.DB
}

func NewDemoTournamentRepository(db *gorm.DB) DemoTournamentRepository {
	return &demoTournamentRepository{db: db}
}

const demoRowColumns = `
	SELECT d.tournament_id, d.event_id, t.code, t.name, d.referee_id, u.email AS referee_email, tu.role, d.created_at
	FROM demo_tournaments d
	JOIN tournaments t ON t.id = d.tournament_id
	JOIN users u ON u.id = d.referee_id
	JOIN tournament_users tu ON tu.tournament_id = d.tournament_id AND tu.user_id = ?`

func (r *demoTournamentRepository) ListDemoTournaments(ctx context.Context, userID uuid.UUID, limit, offset int) ([]DemoTournamentRow, int64, error) {
	var total int64
	// How many demos the user is staff on, ignoring the page.
	err := r.db.WithContext(ctx).Raw(
		`SELECT count(*) FROM demo_tournaments d JOIN tournament_users tu ON tu.tournament_id = d.tournament_id AND tu.user_id = ?`,
		userID,
	).Scan(&total).Error
	if err != nil {
		return nil, 0, fmt.Errorf("count demo tournaments: %w", err)
	}

	var rows []DemoTournamentRow
	// One page of the user's demos with the caller's role and the referee's email, newest demo first.
	err = r.db.WithContext(ctx).Raw(demoRowColumns+` ORDER BY d.created_at DESC, d.tournament_id LIMIT ? OFFSET ?`, userID, limit, offset).
		Scan(&rows).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select demo tournaments: %w", err)
	}

	return rows, total, nil
}

func (r *demoTournamentRepository) GetDemoTournament(ctx context.Context, tournamentID, userID uuid.UUID) (DemoTournamentRow, error) {
	var rows []DemoTournamentRow
	// The one demo with the caller's role and the referee's email; no row when it is not a demo or the caller is not staff.
	err := r.db.WithContext(ctx).Raw(demoRowColumns+` WHERE d.tournament_id = ?`, userID, tournamentID).Scan(&rows).Error
	if err != nil {
		return DemoTournamentRow{}, fmt.Errorf("select demo tournament: %w", err)
	}
	if len(rows) == 0 {
		return DemoTournamentRow{}, fmt.Errorf("select demo tournament: %w", errs.ErrNotFound)
	}

	return rows[0], nil
}
func (r *demoTournamentRepository) GetStorySnapshot(ctx context.Context, row DemoTournamentRow) (StorySnapshot, error) {
	db := r.db.WithContext(ctx)
	var snapshot StorySnapshot

	var statuses []string
	if err := db.Table("events").Where("id = ?", row.EventID).Pluck("status", &statuses).Error; err != nil {
		return StorySnapshot{}, fmt.Errorf("select event status: %w", err)
	}
	if len(statuses) > 0 {
		snapshot.EventStatus = statuses[0]
	}

	statuses = nil
	if err := db.Table("pool_stages").Where("event_id = ?", row.EventID).Pluck("status", &statuses).Error; err != nil {
		return StorySnapshot{}, fmt.Errorf("select pool stage status: %w", err)
	}
	if len(statuses) > 0 {
		snapshot.PoolStageStatus = &statuses[0]
	}

	var err error
	if snapshot.NextPoolBout, err = r.firstBout(ctx, nextPoolBoutSQL, row.EventID); err != nil {
		return StorySnapshot{}, fmt.Errorf("select next pool bout: %w", err)
	}
	if snapshot.NextTableauBout, err = r.firstBout(ctx, nextTableauBoutSQL, row.EventID); err != nil {
		return StorySnapshot{}, fmt.Errorf("select next tableau bout: %w", err)
	}

	// How many bouts the event's tableau has, in any status.
	err = db.Raw(`SELECT count(*) FROM bouts b JOIN direct_eliminations d ON d.id = b.direct_elimination_id WHERE d.event_id = ?`, row.EventID).
		Scan(&snapshot.TableauBouts).Error
	if err != nil {
		return StorySnapshot{}, fmt.Errorf("count tableau bouts: %w", err)
	}

	return snapshot, nil
}

// The first pool bout still to fence, in the planner's poolFocus order: active first, then slot, then pool number.
const nextPoolBoutSQL = `
	SELECT b.id AS bout_id, b.pool_id
	FROM bouts b
	JOIN pools p ON p.id = b.pool_id
	JOIN pool_stages ps ON ps.id = p.pool_stage_id
	WHERE ps.event_id = ? AND b.status <> 'ended'
	ORDER BY (b.status = 'active') DESC, b.slot, p.number
	LIMIT 1`

// The first tableau bout still to fence, in the planner's tableauFocus order: active first, then the biggest round, then slot.
const nextTableauBoutSQL = `
	SELECT b.id AS bout_id, b.round_size
	FROM bouts b
	JOIN direct_eliminations d ON d.id = b.direct_elimination_id
	WHERE d.event_id = ? AND b.status <> 'ended'
	ORDER BY (b.status = 'active') DESC, b.round_size DESC, b.slot
	LIMIT 1`

func (r *demoTournamentRepository) firstBout(ctx context.Context, query string, eventID uuid.UUID) (*NextBout, error) {
	var next NextBout
	result := r.db.WithContext(ctx).Raw(query, eventID).Scan(&next)
	if result.Error != nil {
		return nil, result.Error
	}
	if result.RowsAffected == 0 {
		return nil, nil
	}

	return &next, nil
}
