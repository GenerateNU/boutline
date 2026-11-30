package scoring

import (
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/user"

	"github.com/google/uuid"
)

type ScoringKind string

const (
	ScoringKindTouch  ScoringKind = "touch"
	ScoringKindYellow ScoringKind = "yellow"
	ScoringKindRed    ScoringKind = "red"
	// ScoringKindYellowRed is a yellow card given to a fencer who already has a
	// card, which counts as a red. Clients send yellow; the server converts it.
	ScoringKindYellowRed ScoringKind = "yellow_red"
)

// A row's points always go to CompetitorID, so every score sum ignores Kind: a
// yellow card is worth 0 to the carded fencer, a red card 1 to their opponent.
// CardedCompetitorID names who got the card.
type Scoring struct {
	ID        int64       `gorm:"primaryKey;autoIncrement"`
	CreatedBy uuid.UUID   `gorm:"type:uuid;not null;index"`
	Creator   *user.User  `gorm:"foreignKey:CreatedBy;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	Kind      ScoringKind `gorm:"type:text;not null;default:touch;check:chk_scorings_kind,kind IN ('touch','yellow','red','yellow_red')"`
	// No gorm default: gorm would leave out a yellow card's zero points on insert.
	Points             int        `gorm:"not null;check:chk_scorings_points,points >= 0 AND (points = 0) = (kind = 'yellow')"`
	CompetitorID       uuid.UUID  `gorm:"type:uuid;not null;index"`
	CardedCompetitorID *uuid.UUID `gorm:"type:uuid;check:chk_scorings_card,(carded_competitor_id IS NULL) = (kind = 'touch') AND (kind = 'touch' OR (carded_competitor_id = competitor_id) = (kind = 'yellow'))"`
	BoutID             uuid.UUID  `gorm:"type:uuid;not null;index"`
	Bout               *bout.Bout `gorm:"foreignKey:BoutID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	RevokedAt          *time.Time
	RevokedBy          *uuid.UUID `gorm:"type:uuid"`
	Revoker            *user.User `gorm:"foreignKey:RevokedBy;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	CreatedAt          time.Time
	UpdatedAt          time.Time
}

func (Scoring) TableName() string {
	return "scorings"
}
