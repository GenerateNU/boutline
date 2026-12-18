package pool

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

const poolSheetPoolColumns = "pools.id, pools.pool_stage_id, pool_stages.event_id, pools.number, pools.strip, " +
	"pools.start_time, pools.started_at, pools.completed_at, " +
	"pools.referee_id, referees.first_name AS referee_first_name, referees.last_name AS referee_last_name"

const poolSheetRefereeJoin = "LEFT JOIN users referees ON referees.id = pools.referee_id"

// A pool's fencers are the competitors in its bouts, positioned by registration order.
const poolSheetFencersQuery = `
SELECT m.pool_id, c.id AS competitor_id,
       row_number() OVER (PARTITION BY m.pool_id ORDER BY c.created_at, c.id) AS position,
       c.first_name, c.last_name, COALESCE(c.primary_club, c.team) AS team
FROM (
    SELECT pool_id, competitor_1_id AS competitor_id FROM bouts WHERE pool_id IN ?
    UNION
    SELECT pool_id, competitor_2_id FROM bouts WHERE pool_id IN ?
) AS m
JOIN competitors c ON c.id = m.competitor_id
ORDER BY m.pool_id, position`

// SUM(bigint) is numeric in Postgres, hence the casts back to bigint.
const poolSheetBoutsQuery = `
SELECT b.id, b.pool_id, b.slot, b.status, b.competitor_1_id, b.competitor_2_id, b.advantage_competitor_id, b.location, b.start_time,
       b.referee_id, u.first_name AS referee_first_name, u.last_name AS referee_last_name,
       COALESCE(SUM(s.points) FILTER (WHERE s.competitor_id = b.competitor_1_id), 0)::bigint AS competitor_1_score,
       COALESCE(SUM(s.points) FILTER (WHERE s.competitor_id = b.competitor_2_id), 0)::bigint AS competitor_2_score
FROM bouts b
LEFT JOIN users u ON u.id = b.referee_id
LEFT JOIN scorings s ON s.bout_id = b.id AND s.revoked_at IS NULL
WHERE b.pool_id IN ?
GROUP BY b.id, u.id
ORDER BY b.pool_id, b.slot`

type PoolSheetListFilter struct {
	EventID      *uuid.UUID
	TournamentID *uuid.UUID
	IDs          []uuid.UUID
	Q            string
	Fencer       string
	Club         string
	Status       *PoolSheetStatus
	Number       *int
	Sort         PoolSheetSort
	Limit        int
	Offset       int
}

type PoolSheetRepository interface {
	ListPoolSheets(ctx context.Context, filter PoolSheetListFilter) ([]PoolSheetPoolRow, int64, error)
	// ListPoolSheetOptions covers the pools picked by EventID and IDs, ignoring every other filter.
	ListPoolSheetOptions(ctx context.Context, filter PoolSheetListFilter) (PoolSheetOptionRows, error)
	GetPoolSheetByID(ctx context.Context, id uuid.UUID) (*PoolSheetPoolRow, error)
	// ListPoolSheetsByIDs returns the visible pools among ids, in no particular order.
	ListPoolSheetsByIDs(ctx context.Context, ids []uuid.UUID) ([]PoolSheetPoolRow, error)
	ListPoolSheetFencers(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetFencerRow, error)
	ListPoolSheetBouts(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetBoutRow, error)
	// ReadSnapshot runs read against one read-only, repeatable-read transaction, so
	// a sheet's pools, fencers and bouts all come from the same moment. Under the
	// default read-committed level each query would see edits made in between.
	ReadSnapshot(ctx context.Context, read func(repo PoolSheetRepository) error) error
}

type poolSheetRepository struct {
	db *gorm.DB
}

func NewPoolSheetRepository(db *gorm.DB) PoolSheetRepository {
	return &poolSheetRepository{db: db}
}

func (r *poolSheetRepository) ReadSnapshot(ctx context.Context, read func(repo PoolSheetRepository) error) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return read(&poolSheetRepository{db: tx})
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
}

func (r *poolSheetRepository) ListPoolSheets(ctx context.Context, filter PoolSheetListFilter) ([]PoolSheetPoolRow, int64, error) {
	base := func() *gorm.DB {
		return applyPoolSheetFilters(poolSheetScope(ctx, r.db.WithContext(ctx), filter), filter)
	}

	var total int64
	if err := base().Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count pool sheets: %w", err)
	}

	rows := make([]PoolSheetPoolRow, 0, filter.Limit)
	err := base().
		Joins(poolSheetRefereeJoin).
		Select(poolSheetPoolColumns).
		Order(poolSheetOrder(filter.Sort)).
		Limit(filter.Limit).
		Offset(filter.Offset).
		Scan(&rows).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select pool sheets: %w", err)
	}

	return rows, total, nil
}

func (r *poolSheetRepository) GetPoolSheetByID(ctx context.Context, id uuid.UUID) (*PoolSheetPoolRow, error) {
	var row PoolSheetPoolRow

	err := r.db.WithContext(ctx).
		Table("pools").
		Joins("JOIN pool_stages ON pool_stages.id = pools.pool_stage_id").
		Joins(poolSheetRefereeJoin).
		Scopes(tournamentuser.VisibleTournament(ctx,
			"(SELECT events.tournament_id FROM events WHERE events.id = pool_stages.event_id)")).
		Select(poolSheetPoolColumns).
		Where("pools.id = ?", id).
		Take(&row).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select pool sheet %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select pool sheet %s: %w", id, err)
	}

	return &row, nil
}

func (r *poolSheetRepository) ListPoolSheetsByIDs(ctx context.Context, ids []uuid.UUID) ([]PoolSheetPoolRow, error) {
	rows := make([]PoolSheetPoolRow, 0, len(ids))

	err := r.db.WithContext(ctx).
		Table("pools").
		Joins("JOIN pool_stages ON pool_stages.id = pools.pool_stage_id").
		Joins(poolSheetRefereeJoin).
		Scopes(tournamentuser.VisibleTournament(ctx,
			"(SELECT events.tournament_id FROM events WHERE events.id = pool_stages.event_id)")).
		Select(poolSheetPoolColumns).
		Where("pools.id IN ?", ids).
		Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("select pool sheets: %w", err)
	}

	return rows, nil
}

func (r *poolSheetRepository) ListPoolSheetFencers(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetFencerRow, error) {
	var rows []PoolSheetFencerRow

	err := r.db.WithContext(ctx).Raw(poolSheetFencersQuery, poolIDs, poolIDs).Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("select pool sheet fencers: %w", err)
	}

	return rows, nil
}

func (r *poolSheetRepository) ListPoolSheetBouts(ctx context.Context, poolIDs []uuid.UUID) ([]PoolSheetBoutRow, error) {
	var rows []PoolSheetBoutRow

	if err := r.db.WithContext(ctx).Raw(poolSheetBoutsQuery, poolIDs).Scan(&rows).Error; err != nil {
		return nil, fmt.Errorf("select pool sheet bouts: %w", err)
	}

	return rows, nil
}
