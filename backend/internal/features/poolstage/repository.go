package poolstage

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const poolStageTournamentIDSQL = "(SELECT events.tournament_id FROM events WHERE events.id = pool_stages.event_id)"

type PoolStageRepository interface {
	CreatePoolStage(ctx context.Context, stage *PoolStage) (created bool, err error)
	GetPoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error)
	GetVisiblePoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error)
	GetPoolStageTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error)
	ListPoolStages(ctx context.Context, filter PoolStageListFilter) ([]PoolStage, int64, error)
	UpdatePoolStageByID(ctx context.Context, id uuid.UUID, update PoolStageUpdate) error
	StartPoolStageByID(ctx context.Context, id uuid.UUID, startedAt time.Time) error
	TransitionPoolStageByID(ctx context.Context, id uuid.UUID, transition PoolStageTransition) error
	CountPoolStagePools(ctx context.Context, id uuid.UUID) (total, open int64, err error)
	DeletePoolStageByID(ctx context.Context, id uuid.UUID) error
	ListPoolStageCompetitors(ctx context.Context, competitorIDs []uuid.UUID) ([]PoolStageCompetitor, error)
	ListCheckedInEventCompetitors(ctx context.Context, eventID uuid.UUID) ([]PoolStageCompetitor, error)
}

const poolStageCompetitorColumns = "id, event_id, first_name, last_name, rating, rating_year, team, checked_in_at"

type PoolStageUpdate struct {
	MaxCompetitorPerPool *int
	StartTime            *time.Time
}

func (p PoolStageUpdate) columns() map[string]any {
	columns := make(map[string]any, 2)

	if p.MaxCompetitorPerPool != nil {
		columns["max_competitor_per_pool"] = *p.MaxCompetitorPerPool
	}
	if p.StartTime != nil {
		columns["start_time"] = *p.StartTime
	}

	return columns
}

type PoolStageTransition struct {
	To          PoolStageStatus
	CompletedAt *time.Time
	From        []PoolStageStatus
}

func (t PoolStageTransition) columns() map[string]any {
	columns := map[string]any{"status": t.To}
	if t.CompletedAt != nil {
		columns["completed_at"] = *t.CompletedAt
	}

	return columns
}

type PoolStageListFilter struct {
	EventID *uuid.UUID
	Status  PoolStageStatus
	Limit   int
	Offset  int
}

type poolStageRepository struct {
	db *gorm.DB
}

func NewPoolStageRepository(db *gorm.DB) PoolStageRepository {
	return &poolStageRepository{db: db}
}

func (r *poolStageRepository) CreatePoolStage(ctx context.Context, stage *PoolStage) (bool, error) {
	// DoNothing waits out a competing insert, so the read below sees its row.
	result := r.db.WithContext(ctx).
		Clauses(clause.OnConflict{Columns: []clause.Column{{Name: "event_id"}}, DoNothing: true}).
		Create(stage)
	if result.Error != nil {
		return false, translatePoolStageWriteError("create pool stage", result.Error)
	}

	if result.RowsAffected > 0 {
		return true, nil
	}

	var existing PoolStage
	if err := r.db.WithContext(ctx).Where("event_id = ?", stage.EventID).Take(&existing).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			// A delete committed between the conflicting insert and this read.
			return false, fmt.Errorf("select existing pool stage: %w",
				errs.Public("the pool stage changed while it was being created; try again", errs.ErrConflict))
		}
		return false, fmt.Errorf("select existing pool stage: %w", err)
	}
	*stage = existing

	return false, nil
}

func (r *poolStageRepository) GetPoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error) {
	var stage PoolStage

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&stage).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select pool stage %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select pool stage %s: %w", id, err)
	}

	return &stage, nil
}

func (r *poolStageRepository) GetVisiblePoolStageByID(ctx context.Context, id uuid.UUID) (*PoolStage, error) {
	var stage PoolStage

	err := r.db.WithContext(ctx).
		Scopes(tournamentuser.VisibleTournament(ctx, poolStageTournamentIDSQL)).
		Where("id = ?", id).
		First(&stage).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select pool stage %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select pool stage %s: %w", id, err)
	}

	return &stage, nil
}

func (r *poolStageRepository) GetPoolStageTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error) {
	var tournamentID uuid.UUID

	err := r.db.WithContext(ctx).
		Table("pool_stages").
		Select("events.tournament_id").
		Joins("JOIN events ON events.id = pool_stages.event_id").
		Where("pool_stages.id = ?", id).
		Row().
		Scan(&tournamentID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return uuid.Nil, fmt.Errorf("select pool stage %s tournament: %w", id, errs.ErrNotFound)
		}
		return uuid.Nil, fmt.Errorf("select pool stage %s tournament: %w", id, err)
	}

	return tournamentID, nil
}

func (r *poolStageRepository) ListPoolStages(
	ctx context.Context,
	filter PoolStageListFilter,
) ([]PoolStage, int64, error) {
	query := r.db.WithContext(ctx).Model(&PoolStage{}).Scopes(tournamentuser.VisibleTournament(ctx, poolStageTournamentIDSQL))
	if filter.EventID != nil {
		query = query.Where("event_id = ?", *filter.EventID)
	}
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count pool stages: %w", err)
	}

	stages := make([]PoolStage, 0, filter.Limit)
	err := query.
		Order("created_at DESC").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&stages).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select pool stages: %w", err)
	}

	return stages, total, nil
}

func (r *poolStageRepository) UpdatePoolStageByID(ctx context.Context, id uuid.UUID, update PoolStageUpdate) error {
	return r.updateByID(ctx, id, update.columns(), PoolStageEditableStatuses())
}

func (r *poolStageRepository) StartPoolStageByID(ctx context.Context, id uuid.UUID, startedAt time.Time) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		columns := map[string]any{"status": PoolStageStatusActive, "started_at": startedAt}
		if err := (&poolStageRepository{db: tx}).updateByID(ctx, id, columns, []PoolStageStatus{PoolStageStatusUpcoming}); err != nil {
			return err
		}

		return StartEventOfPoolStageTx(tx, id)
	})
}

func (r *poolStageRepository) TransitionPoolStageByID(
	ctx context.Context,
	id uuid.UUID,
	transition PoolStageTransition,
) error {
	return r.updateByID(ctx, id, transition.columns(), transition.From)
}

func (r *poolStageRepository) updateByID(
	ctx context.Context,
	id uuid.UUID,
	columns map[string]any,
	allowedStatuses []PoolStageStatus,
) error {
	query := r.db.WithContext(ctx).Model(&PoolStage{}).Where("id = ?", id)
	if len(allowedStatuses) > 0 {
		query = query.Where("status IN ?", allowedStatuses)
	}

	result := query.Updates(columns)
	if result.Error != nil {
		return translatePoolStageWriteError(fmt.Sprintf("update pool stage %s", id), result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetPoolStageByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("update pool stage %s: %w", id, errs.ErrConflict)
	}

	return nil
}

// Reads the pools table by name because the pool package imports this one.
func (r *poolStageRepository) CountPoolStagePools(ctx context.Context, id uuid.UUID) (total, open int64, err error) {
	err = r.db.WithContext(ctx).Table("pools").
		Select("count(*), count(*) FILTER (WHERE completed_at IS NULL)").
		Where("pool_stage_id = ?", id).
		Row().Scan(&total, &open)
	if err != nil {
		return 0, 0, fmt.Errorf("count pools of pool stage %s: %w", id, err)
	}

	return total, open, nil
}

func (r *poolStageRepository) ListPoolStageCompetitors(ctx context.Context, competitorIDs []uuid.UUID) ([]PoolStageCompetitor, error) {
	var competitors []PoolStageCompetitor

	err := r.db.WithContext(ctx).
		Table("competitors").
		Select(poolStageCompetitorColumns).
		Where("id IN ?", competitorIDs).
		Scan(&competitors).Error
	if err != nil {
		return nil, fmt.Errorf("select competitors: %w", err)
	}

	return competitors, nil
}

func (r *poolStageRepository) ListCheckedInEventCompetitors(ctx context.Context, eventID uuid.UUID) ([]PoolStageCompetitor, error) {
	var competitors []PoolStageCompetitor

	err := r.db.WithContext(ctx).
		Table("competitors").
		Select(poolStageCompetitorColumns).
		Where("event_id = ? AND checked_in_at IS NOT NULL", eventID).
		Order("last_name, first_name, id").
		Scan(&competitors).Error
	if err != nil {
		return nil, fmt.Errorf("select checked-in competitors: %w", err)
	}

	return competitors, nil
}

func (r *poolStageRepository) DeletePoolStageByID(ctx context.Context, id uuid.UUID) error {
	result := r.db.WithContext(ctx).
		Where("id = ? AND status IN ?", id, PoolStageDeletableStatuses()).
		Delete(&PoolStage{})
	if result.Error != nil {
		// The delete cascades to the stage's pools, and bouts.pool_id restricts
		// deleting any pool that still has bouts.
		if errors.Is(result.Error, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("delete pool stage %s: %w", id,
				errs.Public("a pool stage whose pools have bouts cannot be deleted", errs.ErrConflict))
		}
		return fmt.Errorf("delete pool stage %s: %w", id, result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetPoolStageByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("delete pool stage %s: %w", id, errs.ErrConflict)
	}

	return nil
}

func translatePoolStageWriteError(op string, err error) error {
	if errors.Is(err, gorm.ErrForeignKeyViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("event_id does not reference an existing record", errs.ErrInvalidInput))
	}
	if errors.Is(err, gorm.ErrCheckConstraintViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("pool stage fields violate a constraint", errs.ErrInvalidInput))
	}

	return fmt.Errorf("%s: %w", op, err)
}
