package scoring

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type OvertimeRepository interface {
	// StartOvertime writes nothing once overtime has started, and fails with
	// errs.ErrConflict unless the bout is active and tied.
	StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error
}

type overtimeRepository struct {
	db *gorm.DB
}

func NewOvertimeRepository(db *gorm.DB) OvertimeRepository {
	return &overtimeRepository{db: db}
}

func (r *overtimeRepository) StartOvertime(ctx context.Context, boutID, advantageID uuid.UUID, startedAt time.Time) error {
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var lockedBout bout.Bout
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", boutID).First(&lockedBout).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
			}
			return fmt.Errorf("lock bout %s: %w", boutID, err)
		}
		if lockedBout.OvertimeStartedAt != nil {
			return nil
		}

		// Summed after the lock, in its own statement: touches hold a share lock on the bout
		// while they write, and a subquery in the UPDATE would read the snapshot from before the lock.
		live, err := sumLiveScores(tx, boutID)
		if err != nil {
			return err
		}
		if lockedBout.Status != bout.BoutStatusActive || live[lockedBout.Competitor1ID] != live[lockedBout.Competitor2ID] {
			return fmt.Errorf("bout %s is not active and tied: %w", boutID, errs.ErrConflict)
		}

		err = tx.Model(&bout.Bout{}).Where("id = ?", boutID).Updates(map[string]any{
			"advantage_competitor_id": advantageID,
			"overtime_started_at":     startedAt,
			"clock_elapsed_ms":        0,
			// NULL so the referee phone's next clock save wins.
			"clock_recorded_at": nil,
		}).Error
		if err != nil {
			return fmt.Errorf("start overtime for bout %s: %w", boutID, err)
		}

		return nil
	})
	if err != nil {
		return fmt.Errorf("start overtime: %w", err)
	}

	return nil
}
