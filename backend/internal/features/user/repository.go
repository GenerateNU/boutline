package user

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// userNameSearchColumns must match the migration's indexed expression exactly,
// or the GIN trigram index on users won't be used.
var userNameSearchColumns = []string{"first_name", "last_name"}

type UserRepository interface {
	SignupUser(ctx context.Context, user *User) error
	GetUserByID(ctx context.Context, id uuid.UUID) (*User, error)
	TokenVersion(ctx context.Context, id uuid.UUID) (int, error)
	BumpTokenVersion(ctx context.Context, id uuid.UUID) error
	LoginUser(ctx context.Context, email string) (*User, error)
	ListUsers(ctx context.Context, filter UserListFilter) ([]User, int64, error)
	UpdateUserByID(ctx context.Context, id uuid.UUID, update UserUpdate) error
	DeleteUser(ctx context.Context, id uuid.UUID) error
	ListTournamentsByUser(
		ctx context.Context,
		userID uuid.UUID,
		limit, offset int,
	) ([]tournament.Tournament, int64, error)
}

// Any non-nil fields to be applied as updates
type UserUpdate struct {
	// TODO: determine if we allow email/password updates, and if so what the correct route is
	// Email *string
	// Password  *string
	FirstName *string
	LastName  *string
}

type UserListFilter struct {
	// TODO: other filter criteria
	Term   string
	Limit  int
	Offset int
}

type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) UserRepository {
	return &userRepository{db: db}
}

func (u UserUpdate) columns() map[string]any {
	columns := make(map[string]any, 4)

	if u.FirstName != nil {
		columns["first_name"] = *u.FirstName
	}
	if u.LastName != nil {
		columns["last_name"] = *u.LastName
	}

	return columns
}

func (r *userRepository) SignupUser(ctx context.Context, user *User) error {
	if err := r.db.WithContext(ctx).Create(user).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return fmt.Errorf("insert signup user: %w", errs.ErrDuplicate)
		}
		return fmt.Errorf("insert signup user: %w", err)
	}

	return nil
}

func (r *userRepository) GetUserByID(ctx context.Context, id uuid.UUID) (*User, error) {
	var user User

	err := r.db.WithContext(ctx).Where("id = ?", id).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select user %s: %w", id, errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select user %s: %w", id, err)
	}

	return &user, nil
}

// TokenVersion runs on every authenticated request, so it reads the one column
// rather than loading the row and its password hash. A missing user is
// errs.ErrNotFound.
func (r *userRepository) TokenVersion(ctx context.Context, id uuid.UUID) (int, error) {
	var versions []int
	err := r.db.WithContext(ctx).Model(&User{}).Where("id = ?", id).Limit(1).Pluck("token_version", &versions).Error
	if err != nil {
		return 0, fmt.Errorf("read token version of user %s: %w", id, err)
	}
	if len(versions) == 0 {
		return 0, fmt.Errorf("read token version of user %s: %w", id, errs.ErrNotFound)
	}

	return versions[0], nil
}

// BumpTokenVersion revokes every token the user holds. UpdateColumn leaves
// updated_at alone, since signing out doesn't change the user.
func (r *userRepository) BumpTokenVersion(ctx context.Context, id uuid.UUID) error {
	result := r.db.WithContext(ctx).Model(&User{}).Where("id = ?", id).
		UpdateColumn("token_version", gorm.Expr("token_version + 1"))
	if result.Error != nil {
		return fmt.Errorf("bump token version of user %s: %w", id, result.Error)
	}
	if result.RowsAffected == 0 {
		return fmt.Errorf("bump token version of user %s: %w", id, errs.ErrNotFound)
	}

	return nil
}

func (r *userRepository) LoginUser(ctx context.Context, email string) (*User, error) {
	var user User
	// all emails are normalized
	email = strings.ToLower(strings.TrimSpace(email))

	err := r.db.WithContext(ctx).
		Select("id, email, password, first_name, last_name, token_version, created_at, updated_at").
		Where("email = ?", email).
		First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, fmt.Errorf("select login user: %w", errs.ErrNotFound)
		}
		return nil, fmt.Errorf("select login user: %w", err)
	}

	return &user, nil
}

func (r *userRepository) UpdateUserByID(ctx context.Context, id uuid.UUID, update UserUpdate) error {
	result := r.db.WithContext(ctx).Model(&User{}).Where("id = ?", id).Updates(update.columns())
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrDuplicatedKey) {
			return fmt.Errorf("update user %s: %w", id, errs.ErrDuplicate)
		}
		return fmt.Errorf("update user %s: %w", id, result.Error)
	}

	if result.RowsAffected == 0 {
		return fmt.Errorf("update user %s: %w", id, errs.ErrNotFound)
	}

	return nil
}

func (r *userRepository) ListUsers(ctx context.Context, filter UserListFilter) ([]User, int64, error) {
	// TODO: apply other filters once decided
	query := utils.TrigramMatch(r.db.WithContext(ctx).Model(&User{}), userNameSearchColumns, filter.Term)
	// Also match an email starting with the term. Or applies to the whole WHERE,
	// so any filter added here later must be grouped with the name match.
	if emailMatch, emailArgs := utils.PrefixPredicate([]string{"email"}, filter.Term); emailMatch != "" {
		query = query.Or(emailMatch, emailArgs...)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count users: %w", err)
	}

	query = utils.TrigramOrder(query, userNameSearchColumns, filter.Term, "created_at DESC", "id")

	users := make([]User, 0, filter.Limit)
	// Avoid pulling password ever, makes it harder to leak
	err := query.
		Omit("password").
		Limit(filter.Limit).
		Offset(filter.Offset).
		Find(&users).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select users: %w", err)
	}

	return users, total, nil
}

func (r *userRepository) DeleteUser(ctx context.Context, id uuid.UUID) error {
	result := r.db.WithContext(ctx).Delete(&User{}, "id = ?", id)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrForeignKeyViolated) {
			return fmt.Errorf("delete user %s: %w", id, errs.ErrConflict)
		}
		return fmt.Errorf("delete user %s: %w", id, result.Error)
	}

	if result.RowsAffected == 0 {
		return fmt.Errorf("delete user %s: %w", id, errs.ErrNotFound)
	}

	return nil
}

func (r *userRepository) ListTournamentsByUser(
	ctx context.Context,
	userID uuid.UUID,
	limit, offset int,
) ([]tournament.Tournament, int64, error) {
	query := r.db.WithContext(ctx).
		Model(&tournament.Tournament{}).
		Scopes(tournamentuser.VisibleTournament(ctx, "tournaments.id")).
		Joins("JOIN tournament_users ON tournament_users.tournament_id = tournaments.id").
		Where("tournament_users.user_id = ?", userID)

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count tournaments for user %s: %w", userID, err)
	}

	tournaments := make([]tournament.Tournament, 0, limit)
	err := query.
		Select("tournaments.*").
		Order("tournaments.created_at DESC, tournaments.id").
		Limit(limit).
		Offset(offset).
		Find(&tournaments).Error
	if err != nil {
		return nil, 0, fmt.Errorf("select tournaments for user %s: %w", userID, err)
	}

	return tournaments, total, nil
}
