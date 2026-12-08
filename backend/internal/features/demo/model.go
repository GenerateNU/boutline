package demo

import (
	"time"

	"boutline/internal/features/event"
	"boutline/internal/features/tournament"
	"boutline/internal/features/user"

	"github.com/google/uuid"
)

// DemoTournament marks a tournament as a demo and records the scenario it last
// stood at, so it can be reset.
type DemoTournament struct {
	TournamentID uuid.UUID `gorm:"type:uuid;primaryKey"`
	EventID      uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:uq_demo_tournaments_event_id"`
	RefereeID    uuid.UUID `gorm:"type:uuid;not null;index"`
	Scenario     Scenario  `gorm:"type:text;not null;check:chk_demo_tournaments_scenario,scenario IN ('created','pools_started','pools_one_left','de_started','de_final')"`
	CreatedAt    time.Time
	UpdatedAt    time.Time

	Tournament *tournament.Tournament `gorm:"foreignKey:TournamentID;references:ID;constraint:OnDelete:CASCADE,OnUpdate:CASCADE"`
	Event      *event.Event           `gorm:"foreignKey:EventID;references:ID;constraint:OnDelete:CASCADE,OnUpdate:CASCADE"`
	Referee    *user.User             `gorm:"foreignKey:RefereeID;references:ID;constraint:OnDelete:CASCADE,OnUpdate:CASCADE"`
}

func (DemoTournament) TableName() string {
	return "demo_tournaments"
}
