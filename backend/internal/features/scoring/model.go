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
	// ScoringKindDouble is an épée double touch: one point to each fencer.
	ScoringKindDouble ScoringKind = "double"
)

// A row's points always go to CompetitorID, so every score sum ignores Kind: a
// yellow card is worth 0 to the carded fencer, a red card 1 to their opponent.
// CardedCompetitorID names who got the card.
type Scoring struct {
	ID        int64       `gorm:"primaryKey;autoIncrement"`
	CreatedBy uuid.UUID   `gorm:"type:uuid;not null;index"`
	Creator   *user.User  `gorm:"foreignKey:CreatedBy;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	Kind      ScoringKind `gorm:"type:text;not null;default:touch;check:chk_scorings_kind,kind IN ('touch','yellow','red','yellow_red','double')"`
	// No gorm default: gorm would leave out a yellow card's zero points on insert.
	Points             int        `gorm:"not null;check:chk_scorings_points,points >= 0 AND (points = 0) = (kind = 'yellow')"`
	CompetitorID       uuid.UUID  `gorm:"type:uuid;not null;index;uniqueIndex:idx_scorings_pair_id_competitor_id,priority:2"`
	CardedCompetitorID *uuid.UUID `gorm:"type:uuid;check:chk_scorings_card,(carded_competitor_id IS NULL) = (kind IN ('touch','double')) AND (kind IN ('touch','double') OR (carded_competitor_id = competitor_id) = (kind = 'yellow'))"`
	// A double touch is two rows sharing PairID, one per fencer, because every score
	// query sums points by competitor_id; one row would need each of them to special-case it.
	PairID    *uuid.UUID `gorm:"type:uuid;uniqueIndex:idx_scorings_pair_id_competitor_id,priority:1;check:chk_scorings_pair,(pair_id IS NOT NULL) = (kind = 'double') AND (kind <> 'double' OR points = 1)"`
	BoutID    uuid.UUID  `gorm:"type:uuid;not null;index"`
	Bout      *bout.Bout `gorm:"foreignKey:BoutID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	RevokedAt *time.Time
	RevokedBy *uuid.UUID `gorm:"type:uuid"`
	Revoker   *user.User `gorm:"foreignKey:RevokedBy;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	CreatedAt time.Time
	UpdatedAt time.Time
}

func (Scoring) TableName() string {
	return "scorings"
}
