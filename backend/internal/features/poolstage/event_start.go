package poolstage

import (
	"fmt"

	"boutline/internal/features/event"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// StartEventOfPoolStageTx starts the stage's upcoming event at the stage's started_at, so it
// runs after the stage is stamped. An event that already started matches no row, which is
// not an error.
func StartEventOfPoolStageTx(tx *gorm.DB, stageID uuid.UUID) error {
	err := tx.Exec(`UPDATE events e SET status = ?, started_at = COALESCE(e.started_at, s.started_at), updated_at = now()
		FROM pool_stages s WHERE s.id = ? AND e.id = s.event_id AND e.status = ?`,
		event.EventStatusActive, stageID, event.EventStatusUpcoming).Error
	if err != nil {
		return fmt.Errorf("start event of pool stage %s: %w", stageID, err)
	}

	return nil
}
