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

// OvertimeState is a bout and its live scores, in competitor 1, 2 order.
type OvertimeState struct {
	Bout   bout.Bout
	Scores [2]int
}

type OvertimeStart struct {
	AdvantageCompetitorID uuid.UUID
	StartedAt             time.Time
}

type OvertimeRepository interface {
	// StartOvertime locks the bout FOR UPDATE, sums its live scores, and writes what decide
	// returns (nil writes nothing), in one transaction.
	StartOvertime(ctx context.Context, boutID uuid.UUID, decide func(OvertimeState) (*OvertimeStart, error)) error
}

type overtimeRepository struct {
	db *gorm.DB
}

func NewOvertimeRepository(db *gorm.DB) OvertimeRepository {
	return &overtimeRepository{db: db}
}

func (r *overtimeRepository) StartOvertime(
	ctx context.Context,
	boutID uuid.UUID,
	decide func(OvertimeState) (*OvertimeStart, error),
) error {
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var locked bout.Bout
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ?", boutID).First(&locked).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return fmt.Errorf("lock bout %s: %w", boutID, errs.ErrNotFound)
			}
			return fmt.Errorf("lock bout %s: %w", boutID, err)
		}

		// A separate statement: a subquery in the UPDATE would read the snapshot taken before the lock was granted.
		var rows []struct {
			CompetitorID uuid.UUID
			Total        int
		}
		err := tx.Raw(
			`SELECT competitor_id, SUM(points) AS total FROM scorings WHERE bout_id = ? AND revoked_at IS NULL GROUP BY competitor_id`,
			boutID,
		).Scan(&rows).Error
		if err != nil {
			return fmt.Errorf("sum live scores for bout %s: %w", boutID, err)
		}

		state := OvertimeState{Bout: locked}
		for _, row := range rows {
			switch row.CompetitorID {
			case locked.Competitor1ID:
				state.Scores[0] = row.Total
			case locked.Competitor2ID:
				state.Scores[1] = row.Total
			}
		}

		start, err := decide(state)
		if err != nil || start == nil {
			return err
		}

		err = tx.Model(&bout.Bout{}).Where("id = ?", boutID).Updates(map[string]any{
			"advantage_competitor_id": start.AdvantageCompetitorID,
			"overtime_started_at":     start.StartedAt,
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
