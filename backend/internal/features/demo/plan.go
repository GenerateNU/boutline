package demo

import (
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/competitor"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/event"
	"boutline/internal/features/pool"
	"boutline/internal/features/poolstage"
	"boutline/internal/features/scoring"
	"boutline/internal/features/tournament"

	"github.com/google/uuid"
)

type PlanInput struct {
	Scenario  Scenario
	AdminID   uuid.UUID
	RefereeID uuid.UUID
	Code      string
	Now       time.Time
	// Existing replans a demo in place: its ids are reused and no memberships are planned.
	Existing *ExistingTournament
}

type ExistingTournament struct {
	TournamentID, EventID uuid.UUID
}

// Focus is where a presenter picks the scenario up.
type Focus struct {
	PoolID, BoutID *uuid.UUID
}

// ScenarioPlan is every row of a scenario, ready to insert in the order its fields are listed.
type ScenarioPlan struct {
	Scenario          Scenario
	RefereeID         uuid.UUID
	Tournament        tournament.Tournament
	Event             event.Event
	Competitors       []competitor.Competitor
	PoolStage         *poolstage.PoolStage
	Pools             []pool.Pool
	DirectElimination *directelimination.DirectElimination
	Entries           []directelimination.DrawEntry
	Bouts             []bout.Bout
	Scorings          []scoring.Scoring
	// ConfirmPoolStage asks the writer to end the pool stage once its rows exist.
	ConfirmPoolStage bool
	Focus            Focus
}
