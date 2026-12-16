package pool

import (
	"errors"
	"fmt"
	"time"

	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// LockBoutPool locks the stage then the pool of a bout, in that order, so bout
// transitions serialize with pool edits and each other. It returns nil for a
// bout outside a pool or a missing one.
func LockBoutPool(tx *gorm.DB, boutID uuid.UUID) (*uuid.UUID, error) {
	// Its own unlocked statement: pool_id never changes, and the stage lock has to come first.
	var bout struct{ PoolID *uuid.UUID }
	err := tx.Table("bouts").Select("pool_id").Where("id = ?", boutID).Take(&bout).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("select pool of bout %s: %w", boutID, err)
	}
	if bout.PoolID == nil {
		return nil, nil
	}
	poolID := *bout.PoolID

	if err := LockPoolStage(tx, poolID); err != nil {
		return nil, err
	}
	if err := tx.Exec("SELECT 1 FROM pools WHERE id = ? FOR UPDATE", poolID).Error; err != nil {
		return nil, fmt.Errorf("lock pool %s: %w", poolID, err)
	}

	return &poolID, nil
}

// StartPoolFromBoutTx stamps the pool and activates its upcoming stage and event; any of
// them already being done matches no row, which is not an error.
func StartPoolFromBoutTx(tx *gorm.DB, poolID uuid.UUID, startedAt time.Time) error {
	var pool struct{ PoolStageID uuid.UUID }
	err := tx.Table("pools").Select("pool_stage_id").Where("id = ?", poolID).Take(&pool).Error
	if err != nil {
		return fmt.Errorf("select stage of pool %s: %w", poolID, err)
	}
	stageID := pool.PoolStageID

	err = tx.Model(&poolstage.PoolStage{}).
		Where("id = ? AND status = ?", stageID, poolstage.PoolStageStatusUpcoming).
		Updates(map[string]any{
			"status":     poolstage.PoolStageStatusActive,
			"started_at": gorm.Expr("COALESCE(started_at, ?)", startedAt),
		}).Error
	if err != nil {
		return fmt.Errorf("activate pool stage %s: %w", stageID, err)
	}
	if err := poolstage.StartEventOfPoolStageTx(tx, stageID); err != nil {
		return err
	}

	err = tx.Model(&Pool{}).
		Where("id = ? AND started_at IS NULL", poolID).
		Update("started_at", startedAt).Error
	if err != nil {
		return fmt.Errorf("start pool %s: %w", poolID, err)
	}

	return nil
}

// CompletePoolFromBoutsTx stamps completed_at once every bout of the pool has ended.
func CompletePoolFromBoutsTx(tx *gorm.DB, poolID uuid.UUID, completedAt time.Time) error {
	// The NOT EXISTS runs as its own statement after LockBoutPool's pool lock was granted,
	// so under READ COMMITTED it sees every bout end committed before this transaction got the lock.
	err := tx.Model(&Pool{}).
		Where("id = ? AND completed_at IS NULL", poolID).
		Where("NOT EXISTS (SELECT 1 FROM bouts WHERE bouts.pool_id = pools.id AND bouts.status <> ?)", endedBoutStatus).
		Update("completed_at", completedAt).Error
	if err != nil {
		return fmt.Errorf("complete pool %s: %w", poolID, err)
	}

	return nil
}
