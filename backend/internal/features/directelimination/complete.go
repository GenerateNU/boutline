package directelimination

import (
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ErrFinalNotEnded doesn't wrap errs.ErrConflict; the service words it.
var ErrFinalNotEnded = errors.New("final not ended")

func lockDirectEliminationTx(tx *gorm.DB, id uuid.UUID) (uuid.UUID, DirectEliminationStatus, error) {
	var row struct {
		EventID uuid.UUID
		Status  DirectEliminationStatus
	}
	result := tx.Raw(`SELECT event_id, status FROM direct_eliminations WHERE id = ? FOR UPDATE`, id).Scan(&row)
	if result.Error != nil {
		return uuid.Nil, "", fmt.Errorf("lock direct elimination %s: %w", id, result.Error)
	}
	if result.RowsAffected == 0 {
		return uuid.Nil, "", fmt.Errorf("lock direct elimination %s: %w", id, errs.ErrNotFound)
	}

	return row.EventID, row.Status, nil
}

// completeDirectEliminationTx ends the direct elimination and its event together; an
// already ended one matches no row, so a retry changes nothing.
func completeDirectEliminationTx(tx *gorm.DB, id, eventID uuid.UUID, at time.Time) error {
	// No DE start exists yet, so started_at falls back to the first bout that started.
	err := tx.Exec(`UPDATE direct_eliminations SET status = ?, completed_at = ?, updated_at = ?,
			started_at = COALESCE(started_at, (SELECT MIN(started_at) FROM bouts WHERE direct_elimination_id = ?))
		WHERE id = ? AND status IN ?`,
		DirectEliminationStatusEnded, at, at, id, id,
		[]DirectEliminationStatus{DirectEliminationStatusUpcoming, DirectEliminationStatusActive}).Error
	if err != nil {
		return fmt.Errorf("complete direct elimination %s: %w", id, err)
	}

	return event.EndEventTx(tx, eventID, at)
}
