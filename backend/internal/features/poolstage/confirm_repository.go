package poolstage

import (
	"context"
	"errors"
	"fmt"

	"boutline/internal/errs"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Mirrors bout.BoutStatusEnded; this package can't import bout.
const endedBoutStatus = "ended"

// PoolStageBoutSummary counts what a confirm checks across the stage's pools and bouts.
type PoolStageBoutSummary struct {
	Pools      int64
	EmptyPools int64
	OpenBouts  int64
}

type ConfirmRepository interface {
	// GetPoolStageTournamentID reads without a lock, for the role check before the confirm takes one.
	GetPoolStageTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error)
	WithLockedPoolStage(ctx context.Context, id uuid.UUID, fn func(repo ConfirmRepository, stage PoolStage) error) error
	GetPoolStageBoutSummary(ctx context.Context, id uuid.UUID) (PoolStageBoutSummary, error)
	StampPoolsFromBouts(ctx context.Context, id uuid.UUID) error
	EndPoolStageFromPools(ctx context.Context, id uuid.UUID) error
	GetPoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error)
}

type confirmRepository struct {
	db *gorm.DB
}

func NewConfirmRepository(db *gorm.DB) ConfirmRepository {
	return &confirmRepository{db: db}
}

func (r *confirmRepository) GetPoolStageTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error) {
	return NewPoolStageRepository(r.db).GetPoolStageTournamentID(ctx, id)
}

func (r *confirmRepository) GetPoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error) {
	return NewPoolStageRepository(r.db).GetPoolStageByID(ctx, id)
}

// fn must use the repo it gets; another connection could starve the pool.
func (r *confirmRepository) WithLockedPoolStage(
	ctx context.Context,
	id uuid.UUID,
	fn func(repo ConfirmRepository, stage PoolStage) error,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var stage PoolStage
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", id).Take(&stage).Error
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return fmt.Errorf("lock pool stage %s: %w", id, errs.ErrNotFound)
			}
			return fmt.Errorf("lock pool stage %s: %w", id, err)
		}

		return fn(&confirmRepository{db: tx}, stage)
	})
}

// Reads pools and bouts by table name because pool and bout import this package.
func (r *confirmRepository) GetPoolStageBoutSummary(
	ctx context.Context,
	id uuid.UUID,
) (PoolStageBoutSummary, error) {
	var summary PoolStageBoutSummary
	// Counts the stage's pools, pools without bouts, and bouts not yet ended.
	err := r.db.WithContext(ctx).Raw(`
		SELECT
			count(*) AS pools,
			count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM bouts b WHERE b.pool_id = p.id)) AS empty_pools,
			(SELECT count(*) FROM bouts b JOIN pools bp ON bp.id = b.pool_id
				WHERE bp.pool_stage_id = ? AND b.status <> ?) AS open_bouts
		FROM pools p WHERE p.pool_stage_id = ?`, id, endedBoutStatus, id).
		Scan(&summary).Error
	if err != nil {
		return PoolStageBoutSummary{}, fmt.Errorf("summarize bouts of pool stage %s: %w", id, err)
	}

	return summary, nil
}

func (r *confirmRepository) StampPoolsFromBouts(ctx context.Context, id uuid.UUID) error {
	// Fills each open pool's missing start and end from its bouts' earliest start and latest end.
	err := r.db.WithContext(ctx).Exec(`
		UPDATE pools p SET
			started_at   = COALESCE(p.started_at, LEAST(b.first_start, p.completed_at), now()),
			completed_at = COALESCE(p.completed_at, GREATEST(b.last_end, p.started_at, b.first_start), now()),
			updated_at   = now()
		FROM (SELECT pool_id, COALESCE(min(started_at), min(completed_at)) AS first_start, max(completed_at) AS last_end
			FROM bouts WHERE pool_id IN (SELECT id FROM pools WHERE pool_stage_id = ?) GROUP BY pool_id) b
		WHERE p.id = b.pool_id AND p.pool_stage_id = ? AND (p.started_at IS NULL OR p.completed_at IS NULL)`,
		id, id).Error
	if err != nil {
		return fmt.Errorf("stamp pools of pool stage %s: %w", id, err)
	}

	return nil
}

func (r *confirmRepository) EndPoolStageFromPools(ctx context.Context, id uuid.UUID) error {
	// Ends the stage, filling a missing start from its pools' earliest start and the end from their latest end.
	err := r.db.WithContext(ctx).Exec(`
		UPDATE pool_stages s SET status = ?, started_at = COALESCE(s.started_at, a.first_start, now()),
			completed_at = COALESCE(GREATEST(a.last_end, s.started_at), now()), updated_at = now()
		FROM (SELECT min(started_at) AS first_start, max(completed_at) AS last_end
			FROM pools WHERE pool_stage_id = ?) a
		WHERE s.id = ?`,
		PoolStageStatusEnded, id, id).Error
	if err != nil {
		return fmt.Errorf("end pool stage %s: %w", id, err)
	}

	// A stage confirmed straight from upcoming has still started, and so has its event.
	return StartEventOfPoolStageTx(r.db.WithContext(ctx), id)
}
