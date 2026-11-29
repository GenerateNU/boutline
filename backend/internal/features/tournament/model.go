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
	TournamentSanctioningAuthorityAskFred    TournamentSanctioningAuthority = "askfred"
	TournamentSanctioningAuthorityUSAFencing TournamentSanctioningAuthority = "usa_fencing"
	TournamentSanctioningAuthorityFIE        TournamentSanctioningAuthority = "fie"
	TournamentSanctioningAuthorityOther      TournamentSanctioningAuthority = "other"
)

func (a TournamentSanctioningAuthority) IsValid() bool {
	return a == TournamentSanctioningAuthorityAskFred ||
		a == TournamentSanctioningAuthorityUSAFencing ||
		a == TournamentSanctioningAuthorityFIE ||
		a == TournamentSanctioningAuthorityOther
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
	City       *string              `gorm:"type:text"`
	Venue      *string              `gorm:"type:text"`
	// Where the tournament actually is, from the location picker. city and venue
	// are admin-supplied display text and may deliberately disagree with
	// locality — an address in Roxbury Crossing labelled "Boston".
	Latitude             *float64                        `gorm:"type:double precision;index:idx_tournaments_latitude_longitude,priority:1;check:chk_tournaments_coordinates_paired,(latitude IS NULL) = (longitude IS NULL)"`
	Longitude            *float64                        `gorm:"type:double precision;index:idx_tournaments_latitude_longitude,priority:2"`
	Locality             *string                         `gorm:"type:text"`
	StateCode            *string                         `gorm:"type:text;index"`
	SanctioningAuthority *TournamentSanctioningAuthority `gorm:"type:text;check:chk_tournaments_sanctioning_authority,sanctioning_authority IN ('askfred','usa_fencing','fie','other')"`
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
