package directelimination

import (
	"context"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// AdvanceRepository is what advancing a tableau reads and writes. Build it on the transaction
// that ends the bout, so its reads see that end and its writes commit or roll back with it.
type AdvanceRepository interface {
	LockBoutTableau(ctx context.Context, boutID uuid.UUID) (*TableauPlacement, error)
	ListFeederBouts(ctx context.Context, id uuid.UUID, roundSize, nextSlot int) ([]FeederBout, error)
	ListSeeds(ctx context.Context, id uuid.UUID) ([]uuid.UUID, error)
	HasEndedFinal(ctx context.Context, id uuid.UUID) (bool, error)
	CreateTableauBout(ctx context.Context, bout DrawBout) error
	CompleteDirectElimination(ctx context.Context, id uuid.UUID, completedAt time.Time) error
	EndEvent(ctx context.Context, eventID uuid.UUID, completedAt time.Time) error
}

type advanceRepository struct {
	db *gorm.DB
}

func NewAdvanceRepository(tx *gorm.DB) AdvanceRepository {
	return &advanceRepository{db: tx}
}

func (r *advanceRepository) LockBoutTableau(ctx context.Context, boutID uuid.UUID) (*TableauPlacement, error) {
	var placement struct {
		DirectEliminationID *uuid.UUID
		RoundSize           int
		Slot                int
	}
	err := r.db.WithContext(ctx).
		Raw(`SELECT direct_elimination_id, round_size, slot FROM bouts WHERE id = ?`, boutID).
		Scan(&placement).Error
	if err != nil {
		return nil, fmt.Errorf("select placement of bout %s: %w", boutID, err)
	}
	if placement.DirectEliminationID == nil {
		return nil, nil
	}

	tableau, err := r.lockTableau(ctx, *placement.DirectEliminationID)
	if err != nil {
		return nil, err
	}

	return &TableauPlacement{Tableau: tableau, RoundSize: placement.RoundSize, Slot: placement.Slot}, nil
}

func (r *advanceRepository) lockTableau(ctx context.Context, id uuid.UUID) (LockedTableau, error) {
	var tableau LockedTableau
	result := r.db.WithContext(ctx).
		Raw(`SELECT event_id, status FROM direct_eliminations WHERE id = ? FOR UPDATE`, id).
		Scan(&tableau)
	if result.Error != nil {
		return LockedTableau{}, fmt.Errorf("lock direct elimination %s: %w", id, result.Error)
	}
	if result.RowsAffected == 0 {
		return LockedTableau{}, fmt.Errorf("lock direct elimination %s: %w", id, errs.ErrNotFound)
	}
	tableau.ID = id

	return tableau, nil
}

func (r *advanceRepository) ListFeederBouts(
	ctx context.Context,
	id uuid.UUID,
	roundSize, nextSlot int,
) ([]FeederBout, error) {
	var feeders []FeederBout
	err := r.db.WithContext(ctx).Raw(`
SELECT b.tournament_id, b.slot, b.status, b.points_to_win, b.time_limit_seconds,
       b.competitor_1_id, b.competitor_2_id, b.advantage_competitor_id,
       COALESCE(SUM(s.points) FILTER (WHERE s.competitor_id = b.competitor_1_id), 0)::bigint AS competitor_1_score,
       COALESCE(SUM(s.points) FILTER (WHERE s.competitor_id = b.competitor_2_id), 0)::bigint AS competitor_2_score
FROM bouts b
LEFT JOIN scorings s ON s.bout_id = b.id AND s.revoked_at IS NULL
WHERE b.direct_elimination_id = ? AND b.round_size = ? AND b.slot IN (?, ?)
GROUP BY b.id`, id, roundSize, 2*nextSlot-1, 2*nextSlot).Scan(&feeders).Error
	if err != nil {
		return nil, fmt.Errorf("select bouts feeding slot %d of direct elimination %s: %w", nextSlot, id, err)
	}

	return feeders, nil
}

func (r *advanceRepository) ListSeeds(ctx context.Context, id uuid.UUID) ([]uuid.UUID, error) {
	var seeds []uuid.UUID
	err := r.db.WithContext(ctx).
		Table("direct_elimination_entries").
		Where("direct_elimination_id = ?", id).
		Order("seed").
		Pluck("competitor_id", &seeds).Error
	if err != nil {
		return nil, fmt.Errorf("select entries of direct elimination %s: %w", id, err)
	}

	return seeds, nil
}

func (r *advanceRepository) HasEndedFinal(ctx context.Context, id uuid.UUID) (bool, error) {
	var ended bool
	err := r.db.WithContext(ctx).Raw(`SELECT EXISTS (SELECT 1 FROM bouts
		WHERE direct_elimination_id = ? AND round_size = 2 AND status = ?)`, id, directEliminationBoutStatusEnded).
		Scan(&ended).Error
	if err != nil {
		return false, fmt.Errorf("check final of direct elimination %s: %w", id, err)
	}

	return ended, nil
}

func (r *advanceRepository) CreateTableauBout(ctx context.Context, bout DrawBout) error {
	err := r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "direct_elimination_id"}, {Name: "round_size"}, {Name: "slot"}},
		DoNothing: true,
	}).Create(&bout).Error
	if err != nil {
		return fmt.Errorf("seat slot %d of round %d of direct elimination %s: %w",
			bout.Slot, bout.RoundSize, bout.DirectEliminationID, err)
	}

	return nil
}

func (r *advanceRepository) CompleteDirectElimination(ctx context.Context, id uuid.UUID, completedAt time.Time) error {
	// No DE start exists yet, so started_at falls back to the first bout that started.
	err := r.db.WithContext(ctx).Exec(`UPDATE direct_eliminations SET status = ?, completed_at = ?, updated_at = ?,
			started_at = COALESCE(started_at, (SELECT MIN(started_at) FROM bouts WHERE direct_elimination_id = ?))
		WHERE id = ? AND status IN ?`,
		DirectEliminationStatusEnded, completedAt, completedAt, id, id,
		[]DirectEliminationStatus{DirectEliminationStatusUpcoming, DirectEliminationStatusActive}).Error
	if err != nil {
		return fmt.Errorf("complete direct elimination %s: %w", id, err)
	}

	return nil
}

func (r *advanceRepository) EndEvent(ctx context.Context, eventID uuid.UUID, completedAt time.Time) error {
	return event.EndEventTx(r.db.WithContext(ctx), eventID, completedAt)
}
