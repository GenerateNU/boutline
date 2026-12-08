// Package demo plans and writes whole tournaments frozen mid-event, for presentations.
package demo

import (
	"fmt"
	"math/rand/v2"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
)

// demoSeed fixes every draw and result; if a seed ever leaves a tie at the tableau's cut
// line, the planner test fails and another seed fixes it.
const demoSeed uint64 = 11

// PlanScenario builds every row of the scenario without touching the database. The same
// input gives the same fencers' results, though row ids are fresh.
func PlanScenario(in PlanInput) (ScenarioPlan, error) {
	if !in.Scenario.IsValid() {
		return ScenarioPlan{}, errs.Public(fmt.Sprintf("unknown scenario %q", in.Scenario), errs.ErrInvalidInput)
	}

	spec := scenarioSpecs[in.Scenario]
	timeline := newTimeline(in.Now, spec.boutsPlayed())
	first := timeline.start()
	plan := buildSetup(in, first.Add(-time.Hour), spec.stage != stageSetup)
	if spec.stage == stageSetup {
		return plan, nil
	}

	stageCreatedAt := first.Add(-20 * time.Minute)
	stageStartedAt := first.Add(-2 * time.Minute)
	stage := poolstage.PoolStage{
		ID:                   uuid.New(),
		EventID:              plan.Event.ID,
		MaxCompetitorPerPool: poolMaxFencers,
		Status:               poolstage.PoolStageStatusActive,
		StartedAt:            &stageStartedAt,
		CreatedAt:            stageCreatedAt,
		UpdatedAt:            stageCreatedAt,
	}
	plan.PoolStage = &stage
	plan.Event.Status = event.EventStatusActive
	plan.Event.StartedAt = &stageStartedAt

	rng := rand.New(rand.NewPCG(demoSeed, demoSeed)) //nolint:gosec // a fixed demo draw, not a secret
	var err error
	plan.Pools, plan.Bouts, err = buildPools(stage, plan.Tournament.ID, plan.Competitors, rng)
	if err != nil {
		return ScenarioPlan{}, err
	}

	strength := make(map[uuid.UUID]int, len(plan.Competitors))
	competitorIDs := make([]uuid.UUID, len(plan.Competitors))
	for i, c := range plan.Competitors {
		strength[c.ID] = i
		competitorIDs[i] = c.ID
	}
	p := &player{rng: rng, strength: strength, timeline: timeline, referee: in.RefereeID}

	if spec.stage == stagePools {
		playPoolBouts(p, plan.Bouts, spec.played)
		plan.Scorings = p.scorings
		plan.Focus = poolFocus(plan, spec.played)

		return plan, nil
	}

	playPoolBouts(p, plan.Bouts, poolBoutTotal)
	draw, err := drawTableau(p, rng, plan.Event.ID, plan.Tournament.ID, competitorIDs, plan.Bouts, p.scorings, spec.played)
	if err != nil {
		return ScenarioPlan{}, err
	}
	plan.ConfirmPoolStage = true
	plan.DirectElimination = &draw.de
	plan.Entries = draw.entries
	plan.Bouts = append(plan.Bouts, draw.bouts...)
	plan.Scorings = p.scorings
	plan.Focus = tableauFocus(draw.bouts)

	return plan, nil
}
