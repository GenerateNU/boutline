package pool

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ProgressRepository completes a pool when its last bout ends. It runs inside the
// transaction that ends the bout. A pool's start stays a manual action, since deleting,
// re-seating and re-refereeing a pool all key off it.
type ProgressRepository struct {
	db *gorm.DB
}

func NewProgressRepository(db *gorm.DB) *ProgressRepository {
	return &ProgressRepository{db: db}
}

// CompletePoolOfBout completes the bout's pool if none of its bouts is still open. A
// tableau bout has no pool and is left alone.
func (r *ProgressRepository) CompletePoolOfBout(ctx context.Context, boutID uuid.UUID) error {
	var bout struct{ PoolID *uuid.UUID }
	if err := r.db.WithContext(ctx).Raw("SELECT pool_id FROM bouts WHERE id = ?", boutID).Scan(&bout).Error; err != nil {
		return fmt.Errorf("find pool of bout %s: %w", boutID, err)
	}
	if bout.PoolID == nil {
		return nil
	}

	return r.CompletePool(ctx, *bout.PoolID)
}

// CompletePool sets the pool's missing completed_at to its last bout's end once every bout has ended.
func (r *ProgressRepository) CompletePool(ctx context.Context, poolID uuid.UUID) error {
	// Two of the pool's bouts ending at once queue here, so the later one sees both ended.
	var locked struct{ ID uuid.UUID }
	if err := r.db.WithContext(ctx).Raw("SELECT id FROM pools WHERE id = ? FOR UPDATE", poolID).
		Scan(&locked).Error; err != nil {
		return fmt.Errorf("lock pool %s: %w", poolID, err)
	}

	// Stamps the pool's end from its last bout's end when it has bouts and none is open.
	err := r.db.WithContext(ctx).Exec(`
		UPDATE pools p SET completed_at = b.last_end, updated_at = now()
		FROM (SELECT max(completed_at) AS last_end, count(*) FILTER (WHERE status <> ?) AS open
			FROM bouts WHERE pool_id = ?) b
		WHERE p.id = ? AND p.completed_at IS NULL AND b.open = 0 AND b.last_end IS NOT NULL`,
		endedBoutStatus, poolID, poolID).Error
	if err != nil {
		return fmt.Errorf("complete pool %s: %w", poolID, err)
	}

	return nil
}
