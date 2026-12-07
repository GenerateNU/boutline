package bout

import (
	"time"

	"boutline/internal/features/competitor"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/pool"
	"boutline/internal/features/tournament"
	"boutline/internal/features/user"

	"github.com/google/uuid"
)

type BoutStatus string

const (
	BoutStatusUpcoming BoutStatus = "upcoming"
	BoutStatusActive   BoutStatus = "active"
	BoutStatusEnded    BoutStatus = "ended"
)

func (s BoutStatus) IsValid() bool {
	return s == BoutStatusUpcoming ||
		s == BoutStatusActive ||
		s == BoutStatusEnded
}

// RefereeMode is a referee's one-time choice for a bout: run its clock on the referee
// screen, keep time elsewhere, or enter the final score of a bout fenced off the app.
type RefereeMode string

const (
	RefereeModeTimed   RefereeMode = "timed"
	RefereeModeUntimed RefereeMode = "untimed"
	RefereeModeResult  RefereeMode = "result"
)

const (
	OvertimeSeconds = 60
	// DefaultClockSeconds is what the referee screen counts down from when a bout has no time limit.
	DefaultClockSeconds = 180
)

// Two competitor columns hard-code the number of sides into the table. That is
// knowingly worse than a join table, but every bout here has exactly two.
type Bout struct {
	ID           uuid.UUID              `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	TournamentID uuid.UUID              `gorm:"type:uuid;not null;index"`
	Tournament   *tournament.Tournament `gorm:"foreignKey:TournamentID;references:ID;constraint:OnDelete:CASCADE,OnUpdate:CASCADE"`
	Location     *string                `gorm:"type:text"`
	StartTime    *time.Time
	StartedAt    *time.Time
	CompletedAt  *time.Time
	RefereeID    *uuid.UUID `gorm:"type:uuid;index"`
	Referee      *user.User `gorm:"foreignKey:RefereeID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	PoolID       *uuid.UUID `gorm:"type:uuid;index;uniqueIndex:idx_bouts_pool_id_slot,priority:1;check:chk_bouts_single_stage,pool_id IS NULL OR direct_elimination_id IS NULL"`
	Pool         *pool.Pool `gorm:"foreignKey:PoolID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	// Slot is a bout's 1-based position in whatever it belongs to: its pool's
	// bout order, or its tableau round, top to bottom with Competitor1 as the top
	// fencer. A tableau bout also sets DirectEliminationID and RoundSize, the
	// number of fencers in the round (2 is the final, 4 the semis).
	DirectEliminationID *uuid.UUID                           `gorm:"type:uuid;index;uniqueIndex:idx_bouts_tableau_slot;check:chk_bouts_placement,(direct_elimination_id IS NULL) = (round_size IS NULL) AND (slot IS NULL) = (pool_id IS NULL AND direct_elimination_id IS NULL)"`
	DirectElimination   *directelimination.DirectElimination `gorm:"foreignKey:DirectEliminationID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	RoundSize           *int                                 `gorm:"uniqueIndex:idx_bouts_tableau_slot;check:chk_bouts_round_size,round_size >= 2 AND (round_size & (round_size - 1)) = 0"`
	Slot                *int                                 `gorm:"uniqueIndex:idx_bouts_pool_id_slot,priority:2;uniqueIndex:idx_bouts_tableau_slot;check:chk_bouts_slot,slot >= 1 AND (round_size IS NULL OR slot <= round_size / 2)"`
	TimeLimitSeconds    *int                                 `gorm:"check:chk_bouts_time_limit_seconds,time_limit_seconds > 0"`
	// ClockElapsedMs is how much of the bout's time the referee's clock has run,
	// saved by the referee screen while it keeps time (§15).
	ClockElapsedMs int64 `gorm:"not null;default:0;check:chk_bouts_clock_elapsed_ms,clock_elapsed_ms >= 0"`
	// ClockRecordedAt is when the referee's screen read the saved time; a save
	// recorded earlier than it is stale and ignored.
	ClockRecordedAt *time.Time
	// AdvantageCompetitorID is the fencer with priority, drawn at random when
	// overtime starts; a bout that ends tied goes to them. Once OvertimeStartedAt
	// is set, ClockElapsedMs measures the overtime minute.
	AdvantageCompetitorID *uuid.UUID `gorm:"type:uuid;check:chk_bouts_advantage_competitor,advantage_competitor_id IN (competitor_1_id, competitor_2_id)"`
	OvertimeStartedAt     *time.Time `gorm:"check:chk_bouts_overtime,(overtime_started_at IS NULL) = (advantage_competitor_id IS NULL)"`
	// RefereeMode is how the referee chose to referee the bout, made once; nil until then.
	RefereeMode *RefereeMode `gorm:"type:text;check:chk_bouts_referee_mode,referee_mode IN ('timed','untimed','result')"`
	PointsToWin int          `gorm:"not null;check:chk_bouts_points_to_win,points_to_win > 0"`
	GroupNumber int          `gorm:"not null;default:0;check:chk_bouts_group_number,group_number >= 0"`
	Status      BoutStatus   `gorm:"type:text;not null;index;default:upcoming;check:chk_bouts_status,status IN ('upcoming','active','ended')"`
	// RESTRICT rather than CASCADE so removing a competitor cannot silently
	// erase the bouts they fought.
	Competitor1ID uuid.UUID              `gorm:"column:competitor_1_id;type:uuid;not null;index:idx_bouts_competitor_1_id"`
	Competitor1   *competitor.Competitor `gorm:"foreignKey:Competitor1ID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	Competitor2ID uuid.UUID              `gorm:"column:competitor_2_id;type:uuid;not null;index:idx_bouts_competitor_2_id;check:chk_bouts_distinct_competitors,competitor_1_id <> competitor_2_id"`
	Competitor2   *competitor.Competitor `gorm:"foreignKey:Competitor2ID;references:ID;constraint:OnDelete:RESTRICT,OnUpdate:CASCADE"`
	CreatedAt     time.Time
	UpdatedAt     time.Time
}

func (Bout) TableName() string {
	return "bouts"
}

func (b Bout) ClockLimitMs() int64 {
	if b.OvertimeStartedAt != nil {
		return OvertimeSeconds * 1000
	}
	if b.TimeLimitSeconds != nil {
		return int64(*b.TimeLimitSeconds) * 1000
	}
	return DefaultClockSeconds * 1000
}

func BoutEditableStatuses() []BoutStatus {
	return []BoutStatus{BoutStatusUpcoming}
}

func BoutRefereeModeStatuses() []BoutStatus {
	return []BoutStatus{BoutStatusUpcoming, BoutStatusActive}
}

func BoutDeletableStatuses() []BoutStatus {
	return []BoutStatus{BoutStatusUpcoming, BoutStatusEnded}
}
