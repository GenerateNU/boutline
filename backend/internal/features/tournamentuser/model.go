package tournamentuser

import (
	"time"

	"github.com/google/uuid"
)

type TournamentUserRole string

const (
	TournamentUserRoleReferee TournamentUserRole = "referee"
	TournamentUserRoleAdmin   TournamentUserRole = "admin"
)

func (r TournamentUserRole) IsValid() bool {
	return r == TournamentUserRoleReferee || r == TournamentUserRoleAdmin
}

// Both foreign keys are declared from the owning sides (tournament.Tournament
// and user.User) rather than here, which keeps this package free of feature
// imports so that both of them can depend on it.
type TournamentUser struct {
	UserID       uuid.UUID          `gorm:"type:uuid;primaryKey"`
	TournamentID uuid.UUID          `gorm:"type:uuid;primaryKey;index"`
	Role         TournamentUserRole `gorm:"type:text;not null;check:chk_tournament_users_role,role IN ('referee','admin')"`
	CreatedAt    time.Time
	UpdatedAt    time.Time
}

func (TournamentUser) TableName() string {
	return "tournament_users"
}

type MemberStatus string

const (
	MemberStatusAvailable MemberStatus = "available"
	MemberStatusScheduled MemberStatus = "scheduled"
	MemberStatusOccupied  MemberStatus = "occupied"
)

// AssignmentFencer is one side of the assigned bout; Score is nil until it starts.
type AssignmentFencer struct {
	CompetitorID uuid.UUID
	FirstName    string
	LastName     string
	Club         *string
	Score        *int
}

// MemberAssignment is the bout a member is refereeing now or is down for next.
// A pool bout sets PoolID and PoolNumber; a tableau bout sets RoundSize.
type MemberAssignment struct {
	BoutID     uuid.UUID
	BoutStatus string
	EventID    uuid.UUID
	EventName  string
	PoolID     *uuid.UUID
	PoolNumber *int
	// The member referees the whole pool, not only this bout of it.
	PoolReferee bool
	RoundSize   *int
	BoutNumber  int
	BoutCount   int
	Strip       *string
	StartTime   *time.Time
	Fencers     [2]AssignmentFencer
}

// TournamentMember is a membership joined with the member's name and email, and
// what they're refereeing in the tournament. The service shows the email only to
// the tournament's admins.
type TournamentMember struct {
	TournamentUser `gorm:"embedded"`
	FirstName      string
	LastName       string
	Email          string
	Status         MemberStatus
	Assignment     *MemberAssignment `gorm:"-"`
}
