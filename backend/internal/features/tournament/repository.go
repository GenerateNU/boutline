package tournament

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Great-circle distance in miles between given lat/lon and the row's lat/lon.
// 7917.5117 is the Earth's mean diameter in miles
const haversineMilesSQL = `(7917.5117 * asin(sqrt(
	power(sin(radians(latitude - ?) / 2), 2) +
	cos(radians(?)) * cos(radians(latitude)) * power(sin(radians(longitude - ?) / 2), 2)
)))`

// tournamentNameSearchColumns must match the expression indexed by
// idx_tournaments_name_trgm exactly, or the search falls back to a sequential scan.
var tournamentNameSearchColumns = []string{"name"}

type TournamentRepository interface {
	CreateTournament(ctx context.Context, tournament *Tournament) error
	GetTournamentByID(ctx context.Context, id uuid.UUID) (*Tournament, error)
	GetVisibleTournamentByID(ctx context.Context, id uuid.UUID) (*Tournament, error)
	GetTournamentByCode(ctx context.Context, code string) (*Tournament, error)
	ListTournaments(ctx context.Context, filter TournamentListFilter) ([]Tournament, int64, error)
	ListTournamentCountries(ctx context.Context, filter TournamentCountryFilter) ([]TournamentCountryCount, int64, error)
	UpdateTournamentByID(ctx context.Context, id uuid.UUID, update TournamentUpdate) error
	TransitionTournamentByID(ctx context.Context, id uuid.UUID, transition TournamentTransition) error
	WithLockedTournament(ctx context.Context, id uuid.UUID, fn func(repo TournamentRepository, locked LockedTournament) error) error
}

type LocationUpdate struct {
	Latitude  float64
	Longitude float64
	City      *string // nil when the provider/request gave no locality
	StateCode *string
	Country   *string
}

type TournamentUpdate struct {
	Name                 *string
	Visibility           *TournamentVisibility
	StartTime            *time.Time
	Venue                *string
	Location             *LocationUpdate // nil leaves the four location columns alone
	ClearLocation        bool            // true nulls all four location columns
	SanctioningAuthority *TournamentSanctioningAuthority
}

func (e TournamentUpdate) columns() map[string]any {
	columns := make(map[string]any, 10)

	if e.Name != nil {
		columns["name"] = *e.Name
	}
	if e.Visibility != nil {
		columns["visibility"] = *e.Visibility
	}
	if e.StartTime != nil {
		columns["start_time"] = *e.StartTime
	}
	if e.Venue != nil {
		columns["venue"] = nullIfEmpty(*e.Venue)
	}
	if e.Location != nil {
		columns["latitude"] = e.Location.Latitude
		columns["longitude"] = e.Location.Longitude
		columns["city"] = nullIfEmptyPtr(e.Location.City)
		columns["state_code"] = nullIfEmptyPtr(e.Location.StateCode)
		columns["country"] = nullIfEmptyPtr(e.Location.Country)
	}
	if e.ClearLocation {
		columns["latitude"] = nil
		columns["longitude"] = nil
		columns["city"] = nil
		columns["state_code"] = nil
		columns["country"] = nil
	}
	if e.SanctioningAuthority != nil {
		columns["sanctioning_authority"] = nullIfEmpty(string(*e.SanctioningAuthority))
	}

	return columns
}

type TournamentTransition struct {
	To          TournamentStatus
	StartedAt   *time.Time
	CompletedAt *time.Time
	From        []TournamentStatus
}

func (t TournamentTransition) columns() map[string]any {
	columns := map[string]any{"status": t.To}
	if t.StartedAt != nil {
		columns["started_at"] = *t.StartedAt
	}
	if t.CompletedAt != nil {
		columns["completed_at"] = *t.CompletedAt
	}

	return columns
}

type TournamentListFilter struct {
	Status           TournamentStatus
	Term             string
	StartFrom        time.Time
	StartTo          time.Time
	Visibility       TournamentVisibility
	Club             string
	Country          string
	StateCode        string
	Near             *NearFilter
	AssociatedUserID uuid.UUID
	Limit            int
	Offset           int
}

type TournamentCountryFilter struct {
	Visibility TournamentVisibility
	Limit      int
	Offset     int
}

type TournamentCountryCount struct {
	Code            string
	TournamentCount int64
}

// min/max lat/lon are bounding box values computed by the service
type NearFilter struct {
	Latitude  float64
	Longitude float64
	RadiusMi  float64
	MinLat    float64
	MaxLat    float64
	MinLon    float64
	MaxLon    float64
}

func nullIfEmpty(value string) any {
	if value == "" {
		return nil
	}
	return value
}

func nullIfEmptyPtr(value *string) any {
	if value == nil || *value == "" {
		return nil
	}
	return *value
}

type tournamentRepository struct {
	db *gorm.DB
}

func NewTournamentRepository(db *gorm.DB) TournamentRepository {
	return &tournamentRepository{db: db}
}

// CreateTournament inserts the tournament's Memberships too, through gorm's
// has-many save. Both inserts share the transaction gorm opens around every
// Create, which exists only while SkipDefaultTransaction stays off.
func (r *tournamentRepository) CreateTournament(ctx context.Context, tournament *Tournament) error {
	if err := r.db.WithContext(ctx).Create(tournament).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return fmt.Errorf("create tournament: %w", errs.ErrDuplicate)
		}
		if errors.Is(err, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("create tournament: %w",
				errs.Public("created_by must reference an existing user", errs.ErrInvalidInput))
		}
		return fmt.Errorf("create tournament: %w", err)
	}

	return nil
}

func (r *tournamentRepository) GetTournamentByID(ctx context.Context, id uuid.UUID) (*Tournament, error) {
	var tournament Tournament

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&tournament).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select tournament %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select tournament %s: %w", id, err)
	}

	return &tournament, nil
}

func (r *tournamentRepository) GetVisibleTournamentByID(ctx context.Context, id uuid.UUID) (*Tournament, error) {
	var tournament Tournament

	err := r.db.WithContext(ctx).
		Scopes(tournamentuser.VisibleTournament(ctx, "tournaments.id")).
		Where("id = ?", id).
		First(&tournament).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select tournament %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select tournament %s: %w", id, err)
	}

	return &tournament, nil
}

func (r *tournamentRepository) GetTournamentByCode(ctx context.Context, code string) (*Tournament, error) {
	var tournament Tournament

	err := r.db.WithContext(ctx).Where("code = ?", code).First(&tournament).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select tournament by code: %w", errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select tournament by code: %w", err)
	}

	return &tournament, nil
}

func (r *tournamentRepository) UpdateTournamentByID(
	ctx context.Context,
	id uuid.UUID,
	update TournamentUpdate,
) error {
	return r.updateByID(ctx, id, update.columns(), TournamentEditableStatuses())
}

func (r *tournamentRepository) TransitionTournamentByID(
	ctx context.Context,
	id uuid.UUID,
	transition TournamentTransition,
) error {
	return r.updateByID(ctx, id, transition.columns(), transition.From)
}

// WithLockedTournament runs fn in one transaction that holds the tournament row
// locked and counts its events and pools after that lock, so a concurrent pool
// or event delete can't slip between fn's checks and its write. fn gets a
// repository bound to the transaction.
func (r *tournamentRepository) WithLockedTournament(
	ctx context.Context,
	id uuid.UUID,
	fn func(repo TournamentRepository, locked LockedTournament) error,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var locked LockedTournament

		// Locks the tournament row, which pool creates and event inserts also wait on.
		result := tx.Raw(`SELECT status FROM tournaments WHERE id = ? FOR UPDATE`, id).Scan(&locked)
		if result.Error != nil {
			return fmt.Errorf("lock tournament %s: %w", id, result.Error)
		}
		if result.RowsAffected == 0 {
			return fmt.Errorf("lock tournament %s: %w", id, errs.ErrNotFound)
		}

		// Share-locks the pools so in-flight deletes finish and new ones wait for commit.
		if err := tx.Exec(`
			SELECT 1 FROM pools p
			JOIN pool_stages ps ON ps.id = p.pool_stage_id
			JOIN events e ON e.id = ps.event_id
			WHERE e.tournament_id = ? FOR KEY SHARE OF p`, id).Error; err != nil {
			return fmt.Errorf("lock pools of tournament %s: %w", id, err)
		}

		// Scan zeroes its target first, so the counts get their own struct.
		var counts struct {
			EventCount         int64
			EventsWithoutPools int64
		}
		// Counts the events, and those with no pool in any stage.
		if err := tx.Raw(`
			SELECT count(*) AS event_count,
				count(*) FILTER (WHERE NOT EXISTS (
					SELECT 1 FROM pool_stages ps JOIN pools p ON p.pool_stage_id = ps.id WHERE ps.event_id = e.id
				)) AS events_without_pools
			FROM events e WHERE e.tournament_id = ?`, id).Scan(&counts).Error; err != nil {
			return fmt.Errorf("count events of tournament %s: %w", id, err)
		}
		locked.EventCount = counts.EventCount
		locked.EventsWithoutPools = counts.EventsWithoutPools

		return fn(&tournamentRepository{db: tx}, locked)
	})
}

func (r *tournamentRepository) updateByID(
	ctx context.Context,
	id uuid.UUID,
	columns map[string]any,
	allowedStatuses []TournamentStatus,
) error {
	query := r.db.WithContext(ctx).Model(&Tournament{}).Where("id = ?", id)
	if len(allowedStatuses) > 0 {
		query = query.Where("status IN ?", allowedStatuses)
	}

	result := query.Updates(columns)
	if result.Error != nil {
		return fmt.Errorf("update tournament %s: %w", id, result.Error)
	}

	if result.RowsAffected == 0 {
		if _, err := r.GetTournamentByID(ctx, id); err != nil {
			return err
		}
		return fmt.Errorf("update tournament %s: %w", id, errs.ErrConflict)
	}

	return nil
}

func (r *tournamentRepository) ListTournaments(ctx context.Context, filter TournamentListFilter) ([]Tournament, int64, error) {
	query := r.db.WithContext(ctx).Model(&Tournament{}).Scopes(tournamentuser.VisibleTournament(ctx, "tournaments.id"))
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}
	if filter.Visibility != "" {
		query = query.Where("visibility = ?", filter.Visibility)
	}
	if !filter.StartFrom.IsZero() {
		query = query.Where("start_time >= ?", filter.StartFrom)
	}
	if !filter.StartTo.IsZero() {
		query = query.Where("start_time < ?", filter.StartTo)
	}
	if filter.Country != "" {
		query = query.Where("country = ?", filter.Country)
	}
	if filter.StateCode != "" {
		query = query.Where("state_code = ?", filter.StateCode)
	}
	if near := filter.Near; near != nil {
		// index on bounding box, filter with haversine
		query = query.
			Where("latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?",
				near.MinLat, near.MaxLat, near.MinLon, near.MaxLon).
			Where(haversineMilesSQL+" <= ?",
				near.Latitude, near.Latitude, near.Longitude, near.RadiusMi)
	}
	if filter.AssociatedUserID != uuid.Nil {
		// created_by as well as membership, because tournaments made before the
		// creator got an admin row on create have no tournament_users row for them.
		query = query.Where(`(created_by = ? OR EXISTS (
			SELECT 1 FROM tournament_users
			WHERE tournament_users.tournament_id = tournaments.id AND tournament_users.user_id = ?
		))`, filter.AssociatedUserID, filter.AssociatedUserID)
	}
	if filter.Club != "" {
		// Raw SQL: importing the competitor package here would be an import cycle.
		// Joins through events because competitors.tournament_id is nullable.
		clubFragment, clubArgs := utils.SubstringPredicate(
			[]string{"competitors.primary_club", "competitors.secondary_club"}, filter.Club)
		query = query.Where(fmt.Sprintf(`EXISTS (
			SELECT 1 FROM competitors
			JOIN events ON events.id = competitors.event_id
			WHERE events.tournament_id = tournaments.id
			AND %s)`, clubFragment), clubArgs...)
	}
	query = utils.TrigramMatch(query, tournamentNameSearchColumns, filter.Term)

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count tournaments: %w", err)
	}

	query = utils.TrigramOrder(query, tournamentNameSearchColumns, filter.Term, "created_at DESC", "id")

	tournaments := make([]Tournament, 0, filter.Limit)
	err := query.
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&tournaments).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select tournaments: %w", err)
	}

	return tournaments, total, nil
}

func (r *tournamentRepository) ListTournamentCountries(
	ctx context.Context,
	filter TournamentCountryFilter,
) ([]TournamentCountryCount, int64, error) {
	query := r.db.WithContext(ctx).Model(&Tournament{}).
		Scopes(tournamentuser.VisibleTournament(ctx, "tournaments.id")).
		Where("country IS NOT NULL AND country <> ''")
	if filter.Visibility != "" {
		query = query.Where("visibility = ?", filter.Visibility)
	}

	var total int64
	if err := query.Distinct("country").Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count tournament countries: %w", err)
	}

	countries := make([]TournamentCountryCount, 0, filter.Limit)
	err := query.
		Select("country AS code, COUNT(*) AS tournament_count").
		Group("country").
		Order("country ASC").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Scan(&countries).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select tournament countries: %w", err)
	}

	return countries, total, nil
}
