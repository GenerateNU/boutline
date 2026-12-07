package competitor

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

const (
	competitorTeamColumn = "team"
	competitorClubColumn = "club"

	// One row per club a competitor belongs to; a secondary club that repeats
	// the primary is skipped so that competitor isn't counted twice.
	competitorClubsSource = "SELECT primary_club AS club, tournament_id FROM competitors " +
		"WHERE primary_club IS NOT NULL AND primary_club <> '' " +
		"UNION ALL SELECT secondary_club AS club, tournament_id FROM competitors " +
		"WHERE secondary_club IS NOT NULL AND secondary_club <> '' " +
		"AND secondary_club IS DISTINCT FROM primary_club"
)

var (
	competitorNameSearchColumns = []string{"first_name", "last_name"}
	competitorTeamSearchColumns = []string{competitorTeamColumn}
	competitorClubSearchColumns = []string{competitorClubColumn}
)

type CompetitorRepository interface {
	CreateCompetitor(ctx context.Context, competitor *Competitor) error
	GetCompetitorByID(ctx context.Context, id uuid.UUID) (*Competitor, error)
	GetVisibleCompetitorByID(ctx context.Context, id uuid.UUID) (*Competitor, error)
	ListCompetitors(ctx context.Context, filter CompetitorListFilter) ([]Competitor, int64, int64, error)
	UpdateCompetitorByID(ctx context.Context, id uuid.UUID, update CompetitorUpdate) error
	DeleteCompetitor(ctx context.Context, id uuid.UUID) error
	ListCompetitorIDsInTournament(ctx context.Context, tournamentID uuid.UUID, ids []uuid.UUID) ([]uuid.UUID, error)
	SetCompetitorsCheckedInAt(ctx context.Context, ids []uuid.UUID, checkedInAt time.Time) error
	SetCompetitorAthlete(ctx context.Context, id uuid.UUID, memberNumber string, athleteID uuid.UUID) error
	ListCompetitorTeams(ctx context.Context, filter CompetitorTeamListFilter) ([]CompetitorTeamCount, int64, error)
	ListCompetitorClubs(ctx context.Context, filter CompetitorClubListFilter) ([]CompetitorTeamCount, int64, error)
}

type CompetitorClubListFilter struct {
	Term   string
	Limit  int
	Offset int
}

type CompetitorTeamListFilter struct {
	Term         string
	TournamentID *uuid.UUID
	Limit        int
	Offset       int
}

// CompetitorTeamCount is one distinct team matching a team search, with how
// many competitors are on it.
type CompetitorTeamCount struct {
	Team  string
	Count int64
}

// CompetitorUpdate holds the fields a patch changes; a nil field is left alone.
// EventID is not here on purpose: competitors belong to one event and are not moved.
type CompetitorUpdate struct {
	FirstName     *string
	LastName      *string
	Gender        *Gender
	Birthdate     *time.Time
	Division      *string
	Rating        *Rating
	RatingYear    *int16
	PrimaryClub   *string
	SecondaryClub *string
	MemberNumber  *string
	Team          *string
	CheckedInAt   *time.Time // pointer to the zero time clears the check-in
}

type CompetitorListFilter struct {
	IDs          []uuid.UUID             // empty means don't filter by id
	EventID      *uuid.UUID              // nil means don't filter by event
	TournamentID *uuid.UUID              // nil means don't filter by tournament
	Rating       *Rating                 // nil means don't filter by rating
	Gender       *Gender                 // nil means don't filter by gender
	Birthdate    *time.Time              // nil means don't filter by birthdate
	Division     *string                 // nil means don't filter by division
	CheckedIn    *bool                   // nil means don't filter by check-in
	Team         *string                 // nil means don't filter by team
	ExactTeam    bool                    // match Team exactly rather than as a substring
	Weapon       *event.EventWeapon      // nil means don't filter by weapon
	AgeCategory  *event.EventAgeCategory // nil means don't filter by age category
	Term         string                  // fuzzy match against name; empty means don't filter
	Limit        int
	Offset       int
}

type competitorRepository struct {
	db *gorm.DB
}

func NewCompetitorRepository(db *gorm.DB) CompetitorRepository {
	return &competitorRepository{db: db}
}

func (u CompetitorUpdate) columns() map[string]any {
	columns := make(map[string]any, 12)
	if u.FirstName != nil {
		columns["first_name"] = *u.FirstName
	}
	if u.LastName != nil {
		columns["last_name"] = *u.LastName
	}
	if u.Gender != nil {
		columns["gender"] = string(*u.Gender)
	}
	if u.Birthdate != nil {
		columns["birthdate"] = *u.Birthdate
	}
	if u.Division != nil {
		columns["division"] = *u.Division
	}
	if u.Rating != nil {
		columns["rating"] = string(*u.Rating)
	}
	if u.RatingYear != nil {
		columns["rating_year"] = *u.RatingYear
	}
	if u.PrimaryClub != nil {
		columns["primary_club"] = nullIfEmpty(*u.PrimaryClub)
	}
	if u.SecondaryClub != nil {
		columns["secondary_club"] = nullIfEmpty(*u.SecondaryClub)
	}
	if u.MemberNumber != nil {
		columns["member_number"] = nullIfEmpty(*u.MemberNumber)
		columns["athlete_id"] = nil
	}
	if u.Team != nil {
		columns["team"] = *u.Team
	}
	if u.CheckedInAt != nil {
		columns["checked_in_at"] = nil
		if !u.CheckedInAt.IsZero() {
			columns["checked_in_at"] = *u.CheckedInAt
		}
	}
	return columns
}

func nullIfEmpty(value string) any {
	if value == "" {
		return nil
	}
	return value
}

func (r *competitorRepository) CreateCompetitor(ctx context.Context, competitor *Competitor) error {
	if err := r.db.WithContext(ctx).Create(competitor).Error; err != nil {
		return translateCompetitorWriteError("create competitor", err)
	}
	return nil
}

func (r *competitorRepository) GetCompetitorByID(ctx context.Context, id uuid.UUID) (*Competitor, error) {
	var competitor Competitor

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&competitor).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select competitor %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select competitor %s: %w", id, err)
	}

	return &competitor, nil
}

func (r *competitorRepository) GetVisibleCompetitorByID(ctx context.Context, id uuid.UUID) (*Competitor, error) {
	var competitor Competitor

	err := r.db.WithContext(ctx).
		Scopes(tournamentuser.VisibleTournament(ctx, "competitors.tournament_id")).
		Where("id = ?", id).
		First(&competitor).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select competitor %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select competitor %s: %w", id, err)
	}

	return &competitor, nil
}

func (r *competitorRepository) UpdateCompetitorByID(
	ctx context.Context,
	id uuid.UUID,
	update CompetitorUpdate,
) error {
	result := r.db.WithContext(ctx).Model(&Competitor{}).Where("id = ?", id).Updates(update.columns())
	if result.Error != nil {
		return translateCompetitorWriteError(fmt.Sprintf("update competitor %s", id), result.Error)
	}
	if result.RowsAffected == 0 {
		return fmt.Errorf("update competitor %s: %w", id, errs.ErrNotFound)
	}
	return nil
}

// SetCompetitorAthlete links only while the competitor still has memberNumber, so a link resolved
// from a number a newer update has replaced updates no rows.
func (r *competitorRepository) SetCompetitorAthlete(
	ctx context.Context,
	id uuid.UUID,
	memberNumber string,
	athleteID uuid.UUID,
) error {
	err := r.db.WithContext(ctx).Model(&Competitor{}).
		Where("id = ? AND member_number = ?", id, memberNumber).
		Update("athlete_id", athleteID).Error
	if err != nil {
		return fmt.Errorf("set competitor %s athlete: %w", id, err)
	}
	return nil
}

func (r *competitorRepository) ListCompetitors(
	ctx context.Context,
	filter CompetitorListFilter,
) ([]Competitor, int64, int64, error) {
	query := r.db.WithContext(ctx).Model(&Competitor{}).
		Scopes(tournamentuser.VisibleTournament(ctx, "competitors.tournament_id"))
	if filter.EventID != nil {
		query = query.Where("event_id = ?", *filter.EventID)
	}
	if filter.TournamentID != nil {
		query = query.Where("tournament_id = ?", *filter.TournamentID)
	}
	if filter.Rating != nil {
		query = query.Where("rating = ?", string(*filter.Rating))
	}
	if filter.Gender != nil {
		query = query.Where("gender = ?", string(*filter.Gender))
	}
	if filter.Birthdate != nil {
		query = query.Where("birthdate = ?", filter.Birthdate.Format(birthdateLayout))
	}
	if filter.Division != nil {
		query = query.Where("division = ?", *filter.Division)
	}
	if filter.CheckedIn != nil {
		if *filter.CheckedIn {
			query = query.Where("checked_in_at IS NOT NULL")
		} else {
			query = query.Where("checked_in_at IS NULL")
		}
	}
	if filter.Weapon != nil || filter.AgeCategory != nil {
		// sub-query because events table has weapon and age
		events := r.db.WithContext(ctx).Model(&event.Event{}).Select("id")
		if filter.Weapon != nil {
			events = events.Where("weapon = ?", string(*filter.Weapon))
		}
		if filter.AgeCategory != nil {
			events = events.Where("age_category = ?", string(*filter.AgeCategory))
		}
		query = query.Where("event_id IN (?)", events)
	}
	if filter.Team != nil {
		if filter.ExactTeam {
			query = query.Where(competitorTeamColumn+" = ?", *filter.Team)
		} else {
			query = utils.SubstringMatch(query, competitorTeamSearchColumns, *filter.Team)
		}
	}
	if len(filter.IDs) > 0 {
		query = query.Where("id IN ?", filter.IDs)
	}
	query = utils.TrigramMatch(query, competitorNameSearchColumns, filter.Term)

	var total, checkedIn int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, 0, fmt.Errorf("count competitors: %w", err)
	}
	if err := query.Session(&gorm.Session{}).Where("checked_in_at IS NOT NULL").Count(&checkedIn).Error; err != nil {
		return nil, 0, 0, fmt.Errorf("count checked-in competitors: %w", err)
	}

	// With no term there is no relevance to rank by, so the roster falls back
	// to alphabetical order rather than insertion order.
	query = utils.TrigramOrder(query, competitorNameSearchColumns, filter.Term, "last_name, first_name, id", "id")

	competitors := make([]Competitor, 0, filter.Limit)

	err := query.
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&competitors).Error
	if err != nil {
		return nil, 0, 0, fmt.Errorf("select competitors: %w", err)
	}
	return competitors, total, checkedIn, nil
}

// ListCompetitorTeams matches distinct team names rather than competitor
// rows, so a team with many rostered competitors doesn't crowd out other
// matching teams in the results. There is no teams table yet: team is just a
// free-text column on competitors.
func (r *competitorRepository) ListCompetitorTeams(
	ctx context.Context,
	filter CompetitorTeamListFilter,
) ([]CompetitorTeamCount, int64, error) {
	column := competitorTeamColumn

	// Built fresh rather than reused: chaining Find's Select/Group onto the
	// same *gorm.DB used for the Distinct Count carries the Distinct clause
	// over, and SELECT DISTINCT ... ORDER BY word_similarity(...) is
	// rejected because that expression isn't in the select list.
	var total int64
	// team is "" for an unaffiliated competitor, which is not a club.
	countQuery := utils.TrigramMatch(
		r.db.WithContext(ctx).Model(&Competitor{}).Where("team <> ''"), competitorTeamSearchColumns, filter.Term)
	if filter.TournamentID != nil {
		countQuery = countQuery.Where("tournament_id = ?", *filter.TournamentID)
	}
	if err := countQuery.Distinct(column).Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count competitor team list: %w", err)
	}

	var teams []CompetitorTeamCount
	findQuery := utils.TrigramMatch(
		r.db.WithContext(ctx).Model(&Competitor{}).Where("team <> ''"), competitorTeamSearchColumns, filter.Term)
	if filter.TournamentID != nil {
		findQuery = findQuery.Where("tournament_id = ?", *filter.TournamentID)
	}
	findQuery = findQuery.
		Select(column + " AS team, COUNT(*) AS count").
		Group(column)
	// team is the GROUP BY key, so it's also the tiebreaker: id no longer
	// identifies a row once rows are grouped.
	findQuery = utils.TrigramOrder(findQuery, competitorTeamSearchColumns, filter.Term, column, column)
	err := findQuery.
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&teams).Error
	if err != nil {
		return nil, 0, fmt.Errorf("list competitor teams: %w", err)
	}
	return teams, total, nil
}

// ListCompetitorClubs lists distinct clubs across every visible tournament,
// counting a competitor once per club they name as primary or secondary.
func (r *competitorRepository) ListCompetitorClubs(
	ctx context.Context,
	filter CompetitorClubListFilter,
) ([]CompetitorTeamCount, int64, error) {
	// Built fresh for each query for the same Distinct carry-over reason as
	// ListCompetitorTeams.
	clubs := func() *gorm.DB {
		return utils.TrigramMatch(r.db.WithContext(ctx).Table("(?) AS clubs", r.db.Raw(competitorClubsSource)).
			Scopes(tournamentuser.VisibleTournament(ctx, "clubs.tournament_id")),
			competitorClubSearchColumns, filter.Term)
	}

	var total int64
	if err := clubs().Distinct(competitorClubColumn).Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count competitor club list: %w", err)
	}

	var found []CompetitorTeamCount
	findQuery := clubs().
		Select(competitorClubColumn + " AS team, COUNT(*) AS count").
		Group(competitorClubColumn)
	findQuery = utils.TrigramOrder(findQuery, competitorClubSearchColumns, filter.Term,
		competitorClubColumn, competitorClubColumn)
	err := findQuery.
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&found).Error
	if err != nil {
		return nil, 0, fmt.Errorf("list competitor clubs: %w", err)
	}
	return found, total, nil
}

func (r *competitorRepository) DeleteCompetitor(ctx context.Context, id uuid.UUID) error {
	result := r.db.WithContext(ctx).Delete(&Competitor{}, "id = ?", id)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("delete competitor %s: %w", id, errs.ErrConflict)
		}
		return fmt.Errorf("delete competitor %s: %w", id, result.Error)
	}
	if result.RowsAffected == 0 {
		return fmt.Errorf("delete competitor %s: %w", id, errs.ErrNotFound)
	}

	return nil
}

func (r *competitorRepository) ListCompetitorIDsInTournament(
	ctx context.Context,
	tournamentID uuid.UUID,
	ids []uuid.UUID,
) ([]uuid.UUID, error) {
	var found []uuid.UUID
	err := r.db.WithContext(ctx).Model(&Competitor{}).
		Where("tournament_id = ? AND id IN ?", tournamentID, ids).
		Pluck("id", &found).Error
	if err != nil {
		return nil, fmt.Errorf("list competitor ids in tournament %s: %w", tournamentID, err)
	}
	return found, nil
}

// SetCompetitorsCheckedInAt clears the check-in when checkedInAt is the zero time.
func (r *competitorRepository) SetCompetitorsCheckedInAt(
	ctx context.Context,
	ids []uuid.UUID,
	checkedInAt time.Time,
) error {
	var value any
	if !checkedInAt.IsZero() {
		value = checkedInAt
	}
	err := r.db.WithContext(ctx).Model(&Competitor{}).Where("id IN ?", ids).Update("checked_in_at", value).Error
	if err != nil {
		return fmt.Errorf("set competitors checked in: %w", err)
	}
	return nil
}

// Maps database constraint errors to client-actionable errors
func translateCompetitorWriteError(op string, err error) error {
	if errors.Is(err, gorm.ErrForeignKeyViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("event does not exist", errs.ErrInvalidInput))
	}
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		return fmt.Errorf("%s: %w", op,
			errs.Public(DuplicateMemberNumberMessage, errs.ErrDuplicate))
	}
	if errors.Is(err, gorm.ErrCheckConstraintViolated) {
		return fmt.Errorf("%s: %w", op,
			errs.Public("competitor fields violate a constraint", errs.ErrInvalidInput))
	}
	return fmt.Errorf("%s: %w", op, err)
}

const DuplicateMemberNumberMessage = "a competitor with this member number already exists in this event"
