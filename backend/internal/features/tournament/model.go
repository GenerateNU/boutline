package tournament

import (
	"time"

	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
)

type TournamentStatus string

const (
	TournamentStatusPending TournamentStatus = "pending"
	TournamentStatusActive  TournamentStatus = "active"
	TournamentStatusEnded   TournamentStatus = "ended"
)

func (s TournamentStatus) IsValid() bool {
	return s == TournamentStatusPending ||
		s == TournamentStatusActive ||
		s == TournamentStatusEnded
}

type TournamentVisibility string

const (
	TournamentVisibilityPrivate TournamentVisibility = "private"
	TournamentVisibilityPublic  TournamentVisibility = "public"
)

type TournamentSanctioningAuthority string

const (
	TournamentSanctioningAuthorityASA    TournamentSanctioningAuthority = "asa"
	TournamentSanctioningAuthorityUSFA   TournamentSanctioningAuthority = "usfa"
	TournamentSanctioningAuthorityUSACFC TournamentSanctioningAuthority = "usacfc"
	TournamentSanctioningAuthorityNCAA   TournamentSanctioningAuthority = "ncaa"
	TournamentSanctioningAuthorityNJSIAA TournamentSanctioningAuthority = "njsiaa"
)

func (a TournamentSanctioningAuthority) IsValid() bool {
	return a == TournamentSanctioningAuthorityASA ||
		a == TournamentSanctioningAuthorityUSFA ||
		a == TournamentSanctioningAuthorityUSACFC ||
		a == TournamentSanctioningAuthorityNCAA ||
		a == TournamentSanctioningAuthorityNJSIAA
}

// LockedTournament is what start reads while it holds the tournament row locked.
type LockedTournament struct {
	Status             TournamentStatus
	EventCount         int64
	EventsWithoutPools int64
}

// Deletion is left out on purpose, and it is under consideration. If we
// choose to implement it, deleted_at is a cheap migration.
type Tournament struct {
	ID         uuid.UUID            `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	Name       string               `gorm:"type:text;not null"`
	Visibility TournamentVisibility `gorm:"type:text;not null;check:chk_tournaments_visibility,visibility IN ('private','public')"`
	Code       string               `gorm:"type:text;not null;uniqueIndex:idx_tournaments_code"`
	Status     TournamentStatus     `gorm:"type:text;not null;index;default:pending;check:chk_tournaments_status,status IN ('pending','active','ended')"`
	CreatedBy  uuid.UUID            `gorm:"type:uuid;not null;index"`
	City       *string              `gorm:"type:text"` // From the location picker
	Country    *string              `gorm:"type:text;index"`
	Venue      *string              `gorm:"type:text"`

	Latitude             *float64                        `gorm:"type:double precision;index:idx_tournaments_latitude_longitude,priority:1;check:chk_tournaments_coordinates_paired,(latitude IS NULL) = (longitude IS NULL)"`
	Longitude            *float64                        `gorm:"type:double precision;index:idx_tournaments_latitude_longitude,priority:2"`
	StateCode            *string                         `gorm:"type:text;index"`
	SanctioningAuthority *TournamentSanctioningAuthority `gorm:"type:text;check:chk_tournaments_sanctioning_authority,sanctioning_authority IN ('asa','usfa','usacfc','ncaa','njsiaa')"`
	StartTime            *time.Time
	StartedAt            *time.Time
	CompletedAt          *time.Time
	CreatedAt            time.Time
	UpdatedAt            time.Time

	Memberships []tournamentuser.TournamentUser `gorm:"foreignKey:TournamentID;references:ID;constraint:OnDelete:CASCADE,OnUpdate:CASCADE"`
}

func (v TournamentVisibility) IsValid() bool {
	return v == TournamentVisibilityPrivate || v == TournamentVisibilityPublic
}

func (Tournament) TableName() string {
	return "tournaments"
}

func TournamentEditableStatuses() []TournamentStatus {
	return []TournamentStatus{TournamentStatusPending, TournamentStatusActive}
}
