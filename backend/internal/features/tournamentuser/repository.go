package tournamentuser

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type TournamentUserRepository interface {
	CreateTournamentUser(ctx context.Context, membership *TournamentUser) error
	GetTournamentUser(ctx context.Context, tournamentID, userID uuid.UUID) (*TournamentUser, error)
	ListRolesByUser(ctx context.Context, userID uuid.UUID, tournamentIDs []uuid.UUID) (map[uuid.UUID]TournamentUserRole, error)
	ListMembersByTournament(
		ctx context.Context,
		tournamentID uuid.UUID,
		filter TournamentUserFilter,
	) ([]TournamentMember, int64, error)
	UpdateTournamentUserRole(ctx context.Context, tournamentID, userID uuid.UUID, role TournamentUserRole) error
	DeleteTournamentUser(ctx context.Context, tournamentID, userID uuid.UUID) error
}

type TournamentUserFilter struct {
	Role    TournamentUserRole // empty means any role
	Term    string
	Email   string       // substring of the email; empty means any
	PoolID  *uuid.UUID   // refereeing this pool or one of its bouts; nil means any
	EventID *uuid.UUID   // refereeing a pool or bout of this event; nil means any
	BoutID  *uuid.UUID   // refereeing this bout; nil means any
	Status  MemberStatus // empty means any
	Limit   int
	Offset  int
}

// Joined like idx_users_name_trgm, so the trigram index serves the search.
var memberNameSearchColumns = []string{"users.first_name", "users.last_name"}

// The member's unfinished pools in this tournament, for the two columns below.
const memberOpenPoolsSQL = `FROM pools
	JOIN pool_stages ON pool_stages.id = pools.pool_stage_id
	JOIN events ON events.id = pool_stages.event_id
	WHERE pools.referee_id = tournament_users.user_id
		AND events.tournament_id = tournament_users.tournament_id
		AND pools.completed_at IS NULL`

const memberBoutsSQL = `FROM bouts
	WHERE bouts.referee_id = tournament_users.user_id
		AND bouts.tournament_id = tournament_users.tournament_id`

// Occupied is running a pool right now or refereeing an active bout; scheduled is
// down for an upcoming bout or an unfinished pool without being occupied.
const memberStatusSQL = `(CASE
	WHEN EXISTS (SELECT 1 ` + memberOpenPoolsSQL + ` AND pools.started_at IS NOT NULL)
		OR EXISTS (SELECT 1 ` + memberBoutsSQL + ` AND bouts.status = 'active') THEN 'occupied'
	WHEN EXISTS (SELECT 1 ` + memberOpenPoolsSQL + `)
		OR EXISTS (SELECT 1 ` + memberBoutsSQL + ` AND bouts.status = 'upcoming') THEN 'scheduled'
	ELSE 'available' END)`

// Assigned to this pool, finished or not, directly or through one of its bouts, as
// long as it belongs to the tournament.
const memberRefereesPoolSQL = `(EXISTS (SELECT 1 FROM pools
		JOIN pool_stages ON pool_stages.id = pools.pool_stage_id
		JOIN events ON events.id = pool_stages.event_id
		WHERE pools.referee_id = tournament_users.user_id
			AND events.tournament_id = tournament_users.tournament_id
			AND pools.id = ?)
	OR EXISTS (SELECT 1 ` + memberBoutsSQL + ` AND bouts.pool_id = ?))`

// A pool of the event, or one of its pool or tableau bouts.
const memberRefereesEventSQL = `(EXISTS (SELECT 1 FROM pools
		JOIN pool_stages ON pool_stages.id = pools.pool_stage_id
		WHERE pools.referee_id = tournament_users.user_id AND pool_stages.event_id = ?)
	OR EXISTS (SELECT 1 FROM bouts
		LEFT JOIN pools ON pools.id = bouts.pool_id
		LEFT JOIN pool_stages ON pool_stages.id = pools.pool_stage_id
		LEFT JOIN direct_eliminations ON direct_eliminations.id = bouts.direct_elimination_id
		WHERE bouts.referee_id = tournament_users.user_id
			AND bouts.tournament_id = tournament_users.tournament_id
			AND COALESCE(pool_stages.event_id, direct_eliminations.event_id) = ?))`

const memberRefereesBoutSQL = `EXISTS (SELECT 1 ` + memberBoutsSQL + ` AND bouts.id = ?)`

// One row per referee: the bout they're running, else the next one they're down
// for. Bouts of a pool that has started come first, then by start time. SUM(bigint)
// is numeric in Postgres, hence the cast back to bigint.
const memberAssignmentsSQL = `
SELECT DISTINCT ON (b.referee_id) b.referee_id AS user_id, b.id AS bout_id, b.status AS bout_status,
	e.id AS event_id, e.name AS event_name, p.id AS pool_id, p.number AS pool_number,
	COALESCE(p.referee_id = b.referee_id, false) AS pool_referee, b.round_size,
	b.slot AS bout_number,
	(SELECT COUNT(*) FROM bouts sibling
		WHERE sibling.pool_id = b.pool_id
			OR (sibling.direct_elimination_id = b.direct_elimination_id AND sibling.round_size = b.round_size)) AS bout_count,
	COALESCE(b.location, p.strip) AS strip, COALESCE(b.start_time, p.start_time) AS start_time,
	c1.id AS fencer_1_id, c1.first_name AS fencer_1_first_name, c1.last_name AS fencer_1_last_name,
	COALESCE(c1.primary_club, NULLIF(c1.team, '')) AS fencer_1_club,
	CASE WHEN b.status = 'upcoming' THEN NULL ELSE COALESCE(s1.points, 0) END AS fencer_1_score,
	c2.id AS fencer_2_id, c2.first_name AS fencer_2_first_name, c2.last_name AS fencer_2_last_name,
	COALESCE(c2.primary_club, NULLIF(c2.team, '')) AS fencer_2_club,
	CASE WHEN b.status = 'upcoming' THEN NULL ELSE COALESCE(s2.points, 0) END AS fencer_2_score
FROM bouts b
LEFT JOIN pools p ON p.id = b.pool_id
LEFT JOIN pool_stages ps ON ps.id = p.pool_stage_id
LEFT JOIN direct_eliminations de ON de.id = b.direct_elimination_id
JOIN events e ON e.id = COALESCE(ps.event_id, de.event_id)
JOIN competitors c1 ON c1.id = b.competitor_1_id
JOIN competitors c2 ON c2.id = b.competitor_2_id
LEFT JOIN (SELECT bout_id, competitor_id, SUM(points)::bigint AS points
	FROM scorings WHERE revoked_at IS NULL GROUP BY bout_id, competitor_id) s1
	ON s1.bout_id = b.id AND s1.competitor_id = b.competitor_1_id
LEFT JOIN (SELECT bout_id, competitor_id, SUM(points)::bigint AS points
	FROM scorings WHERE revoked_at IS NULL GROUP BY bout_id, competitor_id) s2
	ON s2.bout_id = b.id AND s2.competitor_id = b.competitor_2_id
WHERE b.tournament_id = ? AND b.referee_id IN ? AND b.status IN ('upcoming', 'active')
ORDER BY b.referee_id, b.status = 'active' DESC, p.started_at IS NULL,
	COALESCE(b.start_time, p.start_time) NULLS LAST, p.number, b.round_size DESC, b.slot`

type assignmentRow struct {
	UserID           uuid.UUID
	BoutID           uuid.UUID
	BoutStatus       string
	EventID          uuid.UUID
	EventName        string
	PoolID           *uuid.UUID
	PoolNumber       *int
	PoolReferee      bool
	RoundSize        *int
	BoutNumber       int
	BoutCount        int
	Strip            *string
	StartTime        *time.Time
	Fencer1ID        uuid.UUID `gorm:"column:fencer_1_id"`
	Fencer1FirstName string    `gorm:"column:fencer_1_first_name"`
	Fencer1LastName  string    `gorm:"column:fencer_1_last_name"`
	Fencer1Club      *string   `gorm:"column:fencer_1_club"`
	Fencer1Score     *int      `gorm:"column:fencer_1_score"`
	Fencer2ID        uuid.UUID `gorm:"column:fencer_2_id"`
	Fencer2FirstName string    `gorm:"column:fencer_2_first_name"`
	Fencer2LastName  string    `gorm:"column:fencer_2_last_name"`
	Fencer2Club      *string   `gorm:"column:fencer_2_club"`
	Fencer2Score     *int      `gorm:"column:fencer_2_score"`
}

func (row assignmentRow) assignment() *MemberAssignment {
	return &MemberAssignment{
		BoutID:      row.BoutID,
		BoutStatus:  row.BoutStatus,
		EventID:     row.EventID,
		EventName:   row.EventName,
		PoolID:      row.PoolID,
		PoolNumber:  row.PoolNumber,
		PoolReferee: row.PoolReferee,
		RoundSize:   row.RoundSize,
		BoutNumber:  row.BoutNumber,
		BoutCount:   row.BoutCount,
		Strip:       row.Strip,
		StartTime:   row.StartTime,
		Fencers: [2]AssignmentFencer{
			{CompetitorID: row.Fencer1ID, FirstName: row.Fencer1FirstName, LastName: row.Fencer1LastName,
				Club: row.Fencer1Club, Score: row.Fencer1Score},
			{CompetitorID: row.Fencer2ID, FirstName: row.Fencer2FirstName, LastName: row.Fencer2LastName,
				Club: row.Fencer2Club, Score: row.Fencer2Score},
		},
	}
}

type tournamentUserRepository struct {
	db *gorm.DB
}

func NewTournamentUserRepository(db *gorm.DB) TournamentUserRepository {
	return &tournamentUserRepository{db: db}
}

func (r *tournamentUserRepository) CreateTournamentUser(ctx context.Context, membership *TournamentUser) error {
	if err := r.db.WithContext(ctx).Create(membership).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return fmt.Errorf("create tournament user: %w", errs.ErrDuplicate)
		}
		if errors.Is(err, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("create tournament user: %w",
				errs.Public("user_id and tournament_id must reference an existing user and tournament",
					errs.ErrInvalidInput))
		}
		return fmt.Errorf("create tournament user: %w", err)
	}

	return nil
}

func (r *tournamentUserRepository) ListMembersByTournament(
	ctx context.Context,
	tournamentID uuid.UUID,
	filter TournamentUserFilter,
) ([]TournamentMember, int64, error) {
	query := r.db.WithContext(ctx).
		Model(&TournamentUser{}).
		Joins("JOIN users ON users.id = tournament_users.user_id").
		Where("tournament_users.tournament_id = ?", tournamentID)
	if filter.Role != "" {
		query = query.Where("tournament_users.role = ?", filter.Role)
	}
	query = utils.TrigramMatch(query, memberNameSearchColumns, filter.Term)
	query = utils.SubstringMatch(query, []string{"users.email"}, filter.Email)
	if filter.PoolID != nil {
		query = query.Where(memberRefereesPoolSQL, *filter.PoolID, *filter.PoolID)
	}
	if filter.EventID != nil {
		query = query.Where(memberRefereesEventSQL, *filter.EventID, *filter.EventID)
	}
	if filter.BoutID != nil {
		query = query.Where(memberRefereesBoutSQL, *filter.BoutID)
	}
	if filter.Status != "" {
		query = query.Where(memberStatusSQL+" = ?", filter.Status)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count users in tournament %s: %w", tournamentID, err)
	}

	query = utils.TrigramOrder(query, memberNameSearchColumns, filter.Term,
		"tournament_users.created_at", "tournament_users.user_id")

	members := make([]TournamentMember, 0, filter.Limit)
	err := query.
		Select("tournament_users.user_id, tournament_users.tournament_id, tournament_users.role, " +
			"tournament_users.created_at, tournament_users.updated_at, users.first_name, users.last_name, users.email, " +
			memberStatusSQL + " AS status").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Scan(&members).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select users in tournament %s: %w", tournamentID, err)
	}

	if err := r.attachAssignments(ctx, tournamentID, members); err != nil {
		return nil, 0, err
	}

	return members, total, nil
}

func (r *tournamentUserRepository) attachAssignments(
	ctx context.Context,
	tournamentID uuid.UUID,
	members []TournamentMember,
) error {
	if len(members) == 0 {
		return nil
	}

	userIDs := make([]uuid.UUID, len(members))
	for i, member := range members {
		userIDs[i] = member.UserID
	}

	var rows []assignmentRow
	if err := r.db.WithContext(ctx).Raw(memberAssignmentsSQL, tournamentID, userIDs).Scan(&rows).Error; err != nil {
		return fmt.Errorf("select assignments in tournament %s: %w", tournamentID, err)
	}

	assignments := make(map[uuid.UUID]*MemberAssignment, len(rows))
	for _, row := range rows {
		assignments[row.UserID] = row.assignment()
	}
	for i := range members {
		members[i].Assignment = assignments[members[i].UserID]
	}

	return nil
}

func (r *tournamentUserRepository) UpdateTournamentUserRole(
	ctx context.Context,
	tournamentID, userID uuid.UUID,
	role TournamentUserRole,
) error {
	result := r.db.WithContext(ctx).
		Model(&TournamentUser{}).
		Where("tournament_id = ? AND user_id = ?", tournamentID, userID).
		Update("role", role)
	if result.Error != nil {
		return fmt.Errorf("update tournament user %s/%s: %w", tournamentID, userID, result.Error)
	}

	if result.RowsAffected == 0 {
		return fmt.Errorf("update tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
	}

	return nil
}

// Leaving the staff clears what the member was down to referee in this tournament:
// upcoming bouts and pools that haven't started. ErrConflict while they're occupied,
// running a pool or a bout; finished bouts keep them as their record. The status is
// read under a row lock so an assignment can't land between the check and the clear.
func (r *tournamentUserRepository) DeleteTournamentUser(
	ctx context.Context,
	tournamentID, userID uuid.UUID,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var member struct{ Status MemberStatus }
		err := tx.Table("tournament_users").
			Select(memberStatusSQL+" AS status").
			Where("tournament_id = ? AND user_id = ?", tournamentID, userID).
			Clauses(clause.Locking{Strength: "UPDATE"}).
			Take(&member).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return fmt.Errorf("delete tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
		}
		if err != nil {
			return fmt.Errorf("delete tournament user %s/%s: %w", tournamentID, userID, err)
		}
		if member.Status == MemberStatusOccupied {
			return fmt.Errorf("delete occupied tournament user %s/%s: %w", tournamentID, userID, errs.ErrConflict)
		}

		err = tx.Exec(`UPDATE bouts SET referee_id = NULL
			WHERE referee_id = ? AND tournament_id = ? AND status = 'upcoming'`, userID, tournamentID).Error
		if err != nil {
			return fmt.Errorf("clear bouts of tournament user %s/%s: %w", tournamentID, userID, err)
		}
		err = tx.Exec(`UPDATE pools SET referee_id = NULL
			FROM pool_stages, events
			WHERE pool_stages.id = pools.pool_stage_id AND events.id = pool_stages.event_id
				AND pools.referee_id = ? AND events.tournament_id = ? AND pools.started_at IS NULL`,
			userID, tournamentID).Error
		if err != nil {
			return fmt.Errorf("clear pools of tournament user %s/%s: %w", tournamentID, userID, err)
		}

		err = tx.Where("tournament_id = ? AND user_id = ?", tournamentID, userID).Delete(&TournamentUser{}).Error
		if err != nil {
			return fmt.Errorf("delete tournament user %s/%s: %w", tournamentID, userID, err)
		}
		return nil
	})
}

func (r *tournamentUserRepository) GetTournamentUser(
	ctx context.Context,
	tournamentID, userID uuid.UUID,
) (*TournamentUser, error) {
	var membership TournamentUser

	err := r.db.WithContext(ctx).
		Where("tournament_id = ? AND user_id = ?", tournamentID, userID).
		First(&membership).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select tournament user %s/%s: %w", tournamentID, userID, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select tournament user %s/%s: %w", tournamentID, userID, err)
	}

	return &membership, nil
}

func (r *tournamentUserRepository) ListRolesByUser(
	ctx context.Context,
	userID uuid.UUID,
	tournamentIDs []uuid.UUID,
) (map[uuid.UUID]TournamentUserRole, error) {
	roles := make(map[uuid.UUID]TournamentUserRole, len(tournamentIDs))
	if len(tournamentIDs) == 0 {
		return roles, nil
	}

	var memberships []TournamentUser
	err := r.db.WithContext(ctx).
		Select("tournament_id", "role").
		Where("user_id = ? AND tournament_id IN ?", userID, tournamentIDs).
		Find(&memberships).Error
	if err != nil {
		return nil, fmt.Errorf("select roles of user %s: %w", userID, err)
	}

	for _, membership := range memberships {
		roles[membership.TournamentID] = membership.Role
	}

	return roles, nil
}
