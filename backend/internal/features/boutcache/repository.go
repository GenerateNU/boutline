package boutcache

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ContainerLookup runs on the base db, never a transaction, so it sees committed rows.
type ContainerLookup interface {
	ListBoutContainers(ctx context.Context, boutIDs []uuid.UUID) (Containers, error)
	ListPoolContainers(ctx context.Context, poolIDs []uuid.UUID) (Containers, error)
	ListPoolStageContainers(ctx context.Context, stageIDs []uuid.UUID) (Containers, error)
	// Pools not yet started and upcoming bouts the user referees in the tournament.
	ListRefereeContainers(ctx context.Context, tournamentID, userID uuid.UUID) (Containers, error)
}

type containerLookup struct {
	db *gorm.DB
}

func NewContainerLookup(db *gorm.DB) ContainerLookup {
	return &containerLookup{db: db}
}

type containerRow struct {
	PoolID              *uuid.UUID
	PoolStageID         *uuid.UUID
	DirectEliminationID *uuid.UUID
}

func (r containerRow) containers() Containers {
	var c Containers
	if r.PoolID != nil {
		c.PoolIDs = []uuid.UUID{*r.PoolID}
	}
	if r.PoolStageID != nil {
		c.PoolStageIDs = []uuid.UUID{*r.PoolStageID}
	}
	if r.DirectEliminationID != nil {
		c.DirectEliminationIDs = []uuid.UUID{*r.DirectEliminationID}
	}

	return c
}

func (l *containerLookup) query(ctx context.Context, sql string, args ...any) (Containers, error) {
	var rows []containerRow
	if err := l.db.WithContext(ctx).Raw(sql, args...).Scan(&rows).Error; err != nil {
		return Containers{}, err
	}

	var merged Containers
	for _, row := range rows {
		merged = merged.Merge(row.containers())
	}

	return merged, nil
}

func (l *containerLookup) ListBoutContainers(ctx context.Context, boutIDs []uuid.UUID) (Containers, error) {
	if len(boutIDs) == 0 {
		return Containers{}, nil
	}

	// The pool, pool stage and direct elimination each bout sits in.
	found, err := l.query(ctx, `
		SELECT b.pool_id, p.pool_stage_id, b.direct_elimination_id
		FROM bouts b
		LEFT JOIN pools p ON p.id = b.pool_id
		WHERE b.id IN ?`, boutIDs)
	if err != nil {
		return Containers{}, fmt.Errorf("list bout containers: %w", err)
	}

	return found, nil
}

func (l *containerLookup) ListPoolContainers(ctx context.Context, poolIDs []uuid.UUID) (Containers, error) {
	if len(poolIDs) == 0 {
		return Containers{}, nil
	}

	// The given pools and the stage each belongs to.
	found, err := l.query(ctx, `
		SELECT id AS pool_id, pool_stage_id
		FROM pools
		WHERE id IN ?`, poolIDs)
	if err != nil {
		return Containers{}, fmt.Errorf("list pool containers: %w", err)
	}

	return found, nil
}

func (l *containerLookup) ListPoolStageContainers(ctx context.Context, stageIDs []uuid.UUID) (Containers, error) {
	if len(stageIDs) == 0 {
		return Containers{}, nil
	}

	// The given stages and every pool in them; a stage with no pools still returns.
	found, err := l.query(ctx, `
		SELECT ps.id AS pool_stage_id, p.id AS pool_id
		FROM pool_stages ps
		LEFT JOIN pools p ON p.pool_stage_id = ps.id
		WHERE ps.id IN ?`, stageIDs)
	if err != nil {
		return Containers{}, fmt.Errorf("list pool stage containers: %w", err)
	}

	return found, nil
}

func (l *containerLookup) ListRefereeContainers(ctx context.Context, tournamentID, userID uuid.UUID) (Containers, error) {
	// Unstarted pools the user referees (with their stage), plus the pool, stage and
	// direct elimination of their upcoming bouts; matches what leaving the staff clears.
	found, err := l.query(ctx, `
		SELECT p.id AS pool_id, p.pool_stage_id, NULL::uuid AS direct_elimination_id
		FROM pools p
		JOIN pool_stages ps ON ps.id = p.pool_stage_id
		JOIN events e ON e.id = ps.event_id
		WHERE p.referee_id = ? AND e.tournament_id = ? AND p.started_at IS NULL
		UNION ALL
		SELECT b.pool_id, p.pool_stage_id, b.direct_elimination_id
		FROM bouts b
		LEFT JOIN pools p ON p.id = b.pool_id
		WHERE b.referee_id = ? AND b.tournament_id = ? AND b.status = 'upcoming'`,
		userID, tournamentID, userID, tournamentID)
	if err != nil {
		return Containers{}, fmt.Errorf("list referee containers: %w", err)
	}

	return found, nil
}
