package event

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type EventRepository interface {
	CreateEvent(ctx context.Context, event *Event) error
	GetEventByID(ctx context.Context, id uuid.UUID) (*Event, error)
	GetVisibleEventByID(ctx context.Context, id uuid.UUID) (*Event, error)
	ListVisibleEventIDs(ctx context.Context, ids []uuid.UUID) ([]uuid.UUID, error)
	ListEvents(ctx context.Context, filter EventListFilter) ([]Event, int64, error)
	ListCompetitorEvents(ctx context.Context, competitorID uuid.UUID) ([]Event, error)
	// CountEventCompetitors maps each event id to its competitor count; an event with none is absent.
	CountEventCompetitors(ctx context.Context, ids []uuid.UUID) (map[uuid.UUID]int64, error)
	UpdateEventByID(ctx context.Context, id uuid.UUID, update EventUpdate) error
	DeleteEventByID(ctx context.Context, id uuid.UUID) error
}

type EventUpdate struct {
	Name        *string
	Type        *EventType
	Weapon      *EventWeapon
	Gender      *EventGender
	AgeCategory *EventAgeCategory
	RatingLimit *EventRatingLimit
	Qualifier   *bool
	StartTime   *time.Time
	Clear       []string // column names to set back to NULL
}

func (e EventUpdate) columns() map[string]any {
	columns := make(map[string]any, 8)

	if e.Name != nil {
		columns["name"] = *e.Name
	}
	if e.Type != nil {
		columns["type"] = *e.Type
	}
	if e.Weapon != nil {
		columns["weapon"] = *e.Weapon
	}
	if e.Gender != nil {
		columns["gender"] = *e.Gender
	}
	if e.AgeCategory != nil {
		columns["age_category"] = *e.AgeCategory
	}
	if e.RatingLimit != nil {
		columns["rating_limit"] = *e.RatingLimit
	}
	if e.Qualifier != nil {
		columns["qualifier"] = *e.Qualifier
	}
	if e.StartTime != nil {
		columns["start_time"] = *e.StartTime
	}
	for _, column := range e.Clear {
		columns[column] = nil
	}

	return columns
}

type EventListFilter struct {
	TournamentID *uuid.UUID
	Status       EventStatus
	Limit        int
	Offset       int
}

type eventRepository struct {
	db *gorm.DB
}

func NewEventRepository(db *gorm.DB) EventRepository {
	return &eventRepository{db: db}
}

func (r *eventRepository) CreateEvent(ctx context.Context, event *Event) error {
	if err := r.db.WithContext(ctx).Create(event).Error; err != nil {
		return translateEventWriteError("create event", err)
	}

	return nil
}

func (r *eventRepository) GetEventByID(ctx context.Context, id uuid.UUID) (*Event, error) {
	var event Event

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&event).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select event %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select event %s: %w", id, err)
	}

	return &event, nil
}

func (r *eventRepository) GetVisibleEventByID(ctx context.Context, id uuid.UUID) (*Event, error) {
	var event Event

	err := r.db.WithContext(ctx).
		Scopes(tournamentuser.VisibleTournament(ctx, "events.tournament_id")).
		Where("id = ?", id).
		First(&event).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select event %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select event %s: %w", id, err)
	}

	return &event, nil
}

func (r *eventRepository) ListVisibleEventIDs(ctx context.Context, ids []uuid.UUID) ([]uuid.UUID, error) {
	var visible []uuid.UUID

	err := r.db.WithContext(ctx).Model(&Event{}).
		Scopes(tournamentuser.VisibleTournament(ctx, "events.tournament_id")).
		Where("events.id IN ?", ids).
		Pluck("events.id", &visible).Error
	if err != nil {
		return nil, fmt.Errorf("select visible events of %d ids: %w", len(ids), err)
	}

	return visible, nil
}

func (r *eventRepository) ListEvents(ctx context.Context, filter EventListFilter) ([]Event, int64, error) {
	query := r.db.WithContext(ctx).Model(&Event{}).
		Scopes(tournamentuser.VisibleTournament(ctx, "events.tournament_id"))
	if filter.TournamentID != nil {
		query = query.Where("tournament_id = ?", *filter.TournamentID)
	}
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count events: %w", err)
	}

	events := make([]Event, 0, filter.Limit)
	err := query.
		Order("created_at DESC").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&events).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select events: %w", err)
	}

	return events, total, nil
}

// ListCompetitorEvents finds the events of every entry the competitor's person has in
// its tournament. Entries are one row per event, so the person is matched on name,
// birthdate and gender. Earliest start first, unscheduled events last.
func (r *eventRepository) ListCompetitorEvents(ctx context.Context, competitorID uuid.UUID) ([]Event, error) {
	db := r.db.WithContext(ctx)

	var found int64
	if err := db.Table("competitors").Where("id = ?", competitorID).
		Scopes(tournamentuser.VisibleTournament(ctx, "competitors.tournament_id")).
		Limit(1).Count(&found).Error; err != nil {
		return nil, fmt.Errorf("check competitor %s: %w", competitorID, err)
	}
	if found == 0 {
		return nil, fmt.Errorf("select competitor %s: %w", competitorID, errs.ErrNotFound)
	}

	// Event ids of the tournament's entries that share the competitor's name, birthdate and gender.
	entered := db.Table("competitors AS c").
		Select("c.event_id").
		Joins("JOIN competitors me ON me.id = ?", competitorID).
		Where(`c.tournament_id = me.tournament_id AND c.birthdate = me.birthdate AND c.gender = me.gender
			AND lower(c.first_name) = lower(me.first_name) AND lower(c.last_name) = lower(me.last_name)`)

	events := []Event{}
	err := db.Model(&Event{}).
		Where("id IN (?)", entered).
		Order("start_time IS NULL, start_time, name, id").
		Find(&events).Error
	if err != nil {
		return nil, fmt.Errorf("select events for competitor %s: %w", competitorID, err)
	}

	return events, nil
}

func (r *eventRepository) CountEventCompetitors(ctx context.Context, ids []uuid.UUID) (map[uuid.UUID]int64, error) {
	var rows []struct {
		EventID uuid.UUID
		Count   int64
	}

	// Entries per event, over the same visible competitors GET /competitors lists.
	err := r.db.WithContext(ctx).
		Table("competitors").
		Scopes(tournamentuser.VisibleTournament(ctx, "competitors.tournament_id")).
		Select("event_id, COUNT(*) AS count").
		Where("event_id IN ?", ids).
		Group("event_id").
		Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("count event competitors: %w", err)
	}

	counts := make(map[uuid.UUID]int64, len(rows))
	for _, row := range rows {
		counts[row.EventID] = row.Count
	}

	return counts, nil
}

func (r *eventRepository) UpdateEventByID(ctx context.Context, id uuid.UUID, update EventUpdate) error {
	query := r.db.WithContext(ctx).Model(&Event{}).
		Where("id = ? AND status IN ?", id, EventEditableStatuses())

	result := query.Updates(update.columns())
	if result.Error != nil {
		return translateEventWriteError(fmt.Sprintf("update event %s", id), result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetEventByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("update event %s: %w", id, errs.ErrConflict)
	}

	return nil
}

// EndEventTx ends an upcoming or active event inside the caller's transaction; an
// event that already ended matches no row, which is not an error.
func EndEventTx(tx *gorm.DB, id uuid.UUID, completedAt time.Time) error {
	err := tx.Model(&Event{}).
		Where("id = ? AND status IN ?", id, []EventStatus{EventStatusUpcoming, EventStatusActive}).
		Updates(map[string]any{"status": EventStatusEnded, "completed_at": completedAt}).Error
	if err != nil {
		return fmt.Errorf("end event %s: %w", id, err)
	}

	return nil
}

func (r *eventRepository) DeleteEventByID(ctx context.Context, id uuid.UUID) error {
	result := r.db.WithContext(ctx).
		Where("id = ? AND status IN ?", id, EventDeletableStatuses()).
		Delete(&Event{})
	if result.Error != nil {
		return fmt.Errorf("delete event %s: %w", id, result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetEventByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("delete event %s: %w", id, errs.ErrConflict)
	}

	return nil
}

func translateEventWriteError(op string, err error) error {
	if errors.Is(err, gorm.ErrForeignKeyViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("tournament_id does not reference an existing record", errs.ErrInvalidInput))
	}
	if errors.Is(err, gorm.ErrCheckConstraintViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("event fields violate a constraint", errs.ErrInvalidInput))
	}

	return fmt.Errorf("%s: %w", op, err)
}
