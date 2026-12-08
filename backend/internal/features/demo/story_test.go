package demo

import (
	"cmp"
	"slices"
	"testing"

	"boutline/internal/features/bout"
	"boutline/internal/features/event"
	"boutline/internal/features/poolstage"

	"github.com/google/uuid"
)

func TestPlanScenarioReusesExistingTournament(t *testing.T) {
	existing := &ExistingTournament{TournamentID: uuid.New(), EventID: uuid.New()}
	for _, scenario := range []Scenario{ScenarioCreated, ScenarioPoolsStarted, ScenarioDEFinal} {
		t.Run(string(scenario), func(t *testing.T) {
			refereeID := uuid.New()
			plan, err := PlanScenario(PlanInput{
				Scenario: scenario, AdminID: uuid.New(), RefereeID: refereeID, Code: "ABC234", Now: testNow, Existing: existing,
			})
			if err != nil {
				t.Fatal(err)
			}
			if plan.Tournament.ID != existing.TournamentID || plan.Event.ID != existing.EventID {
				t.Errorf("ids = %s/%s, want %s/%s", plan.Tournament.ID, plan.Event.ID, existing.TournamentID, existing.EventID)
			}
			if plan.Tournament.Memberships != nil {
				t.Errorf("memberships = %v, want none", plan.Tournament.Memberships)
			}
			if plan.Scenario != scenario || plan.RefereeID != refereeID {
				t.Errorf("scenario/referee = %s/%s, want %s/%s", plan.Scenario, plan.RefereeID, scenario, refereeID)
			}
			for _, c := range plan.Competitors {
				if c.EventID != existing.EventID || c.TournamentID != existing.TournamentID {
					t.Fatalf("competitor %s not on the existing event", c.ID)
				}
			}
			for _, b := range plan.Bouts {
				if b.TournamentID != existing.TournamentID {
					t.Fatalf("bout %s not on the existing tournament", b.ID)
				}
			}
		})
	}
}

func TestDeriveStory(t *testing.T) {
	boutID, poolID := uuid.New(), uuid.New()
	size := func(n int) *int { return &n }
	status := func(s string) *string { return &s }
	active, upcoming, ended := string(event.EventStatusActive), string(event.EventStatusUpcoming), string(event.EventStatusEnded)
	activeStage, upcomingStage := string(poolstage.PoolStageStatusActive), string(poolstage.PoolStageStatusUpcoming)

	tests := []struct {
		name      string
		snapshot  StorySnapshot
		wantStage StoryStage
		wantPool  *uuid.UUID
		wantBout  *uuid.UUID
	}{
		{"ended event", StorySnapshot{EventStatus: ended, TableauBouts: 3, NextTableauBout: &NextBout{BoutID: boutID}}, StoryStageFinished, nil, nil},
		{"tableau fully fenced", StorySnapshot{EventStatus: active, TableauBouts: 3}, StoryStageFinished, nil, nil},
		{"final to fence", StorySnapshot{EventStatus: active, TableauBouts: 3, NextTableauBout: &NextBout{BoutID: boutID, RoundSize: size(2)}}, StoryStageFinal, nil, &boutID},
		{"earlier tableau round", StorySnapshot{EventStatus: active, TableauBouts: 7, NextTableauBout: &NextBout{BoutID: boutID, RoundSize: size(4)}}, StoryStageTableau, nil, &boutID},
		{"no pool stage", StorySnapshot{EventStatus: upcoming}, StoryStageSetup, nil, nil},
		{"upcoming pool stage", StorySnapshot{EventStatus: upcoming, PoolStageStatus: status(upcomingStage)}, StoryStageSetup, nil, nil},
		{"pool bout to fence", StorySnapshot{EventStatus: active, PoolStageStatus: status(activeStage), NextPoolBout: &NextBout{BoutID: boutID, PoolID: &poolID}}, StoryStagePools, &poolID, &boutID},
		{"pools fenced", StorySnapshot{EventStatus: active, PoolStageStatus: status(activeStage)}, StoryStagePoolsDone, nil, nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			stage, focus := DeriveStory(tt.snapshot)
			if stage != tt.wantStage {
				t.Errorf("stage = %q, want %q", stage, tt.wantStage)
			}
			if !sameID(focus.PoolID, tt.wantPool) || !sameID(focus.BoutID, tt.wantBout) {
				t.Errorf("focus = %+v, want pool %v bout %v", focus, tt.wantPool, tt.wantBout)
			}
		})
	}
}

func TestDeriveStoryFromPlannedScenarios(t *testing.T) {
	tests := []struct {
		scenario Scenario
		want     StoryStage
	}{
		{ScenarioCreated, StoryStageSetup},
		{ScenarioPoolsStarted, StoryStagePools},
		{ScenarioPoolsOneLeft, StoryStagePools},
		{ScenarioDEStarted, StoryStageTableau},
		{ScenarioDEFinal, StoryStageFinal},
	}
	for _, tt := range tests {
		t.Run(string(tt.scenario), func(t *testing.T) {
			plan := planFor(t, tt.scenario, uuid.New(), uuid.New())

			stage, focus := DeriveStory(snapshotOf(plan))
			if stage != tt.want {
				t.Errorf("stage = %q, want %q", stage, tt.want)
			}
			if !sameID(focus.PoolID, plan.Focus.PoolID) || !sameID(focus.BoutID, plan.Focus.BoutID) {
				t.Errorf("focus = %+v, want %+v", focus, plan.Focus)
			}
		})
	}
}

func sameID(a, b *uuid.UUID) bool {
	if a == nil || b == nil {
		return a == b
	}

	return *a == *b
}

// snapshotOf reads a plan the way the repository will read the database.
func snapshotOf(plan ScenarioPlan) StorySnapshot {
	snapshot := StorySnapshot{EventStatus: string(plan.Event.Status)}

	poolNumbers := map[uuid.UUID]int{}
	if plan.PoolStage != nil {
		stageStatus := string(plan.PoolStage.Status)
		snapshot.PoolStageStatus = &stageStatus
	}
	for _, p := range plan.Pools {
		poolNumbers[p.ID] = p.Number
	}

	var poolBouts, tableauBouts []bout.Bout
	for _, b := range plan.Bouts {
		if b.DirectEliminationID != nil {
			snapshot.TableauBouts++
		}
		if b.Status == bout.BoutStatusEnded {
			continue
		}
		if b.DirectEliminationID != nil {
			tableauBouts = append(tableauBouts, b)
		} else {
			poolBouts = append(poolBouts, b)
		}
	}

	notActiveFirst := func(a, b bout.Bout) int {
		return cmp.Compare(boolRank(a.Status != bout.BoutStatusActive), boolRank(b.Status != bout.BoutStatusActive))
	}
	slices.SortFunc(poolBouts, func(a, b bout.Bout) int {
		return cmp.Or(notActiveFirst(a, b), cmp.Compare(*a.Slot, *b.Slot), cmp.Compare(poolNumbers[*a.PoolID], poolNumbers[*b.PoolID]))
	})
	slices.SortFunc(tableauBouts, func(a, b bout.Bout) int {
		return cmp.Or(notActiveFirst(a, b), cmp.Compare(*b.RoundSize, *a.RoundSize), cmp.Compare(*a.Slot, *b.Slot))
	})
	if len(poolBouts) > 0 {
		snapshot.NextPoolBout = &NextBout{BoutID: poolBouts[0].ID, PoolID: poolBouts[0].PoolID}
	}
	if len(tableauBouts) > 0 {
		snapshot.NextTableauBout = &NextBout{BoutID: tableauBouts[0].ID, RoundSize: tableauBouts[0].RoundSize}
	}

	return snapshot
}

func boolRank(b bool) int {
	if b {
		return 1
	}

	return 0
}
