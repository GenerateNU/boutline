package directelimination

import "github.com/google/uuid"

type LockedTableau struct {
	ID      uuid.UUID
	EventID uuid.UUID
	Status  DirectEliminationStatus
}

type TableauPlacement struct {
	Tableau   LockedTableau
	RoundSize int
	Slot      int
}

// FeederBout is one of the two bouts feeding a next-round slot, with its live touch totals.
type FeederBout struct {
	TournamentID          uuid.UUID
	Slot                  int
	Status                string
	PointsToWin           int
	TimeLimitSeconds      int
	Competitor1ID         uuid.UUID `gorm:"column:competitor_1_id"`
	Competitor2ID         uuid.UUID `gorm:"column:competitor_2_id"`
	AdvantageCompetitorID *uuid.UUID
	Competitor1Score      int `gorm:"column:competitor_1_score"`
	Competitor2Score      int `gorm:"column:competitor_2_score"`
}
