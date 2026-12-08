package demo

import (
	"slices"
	"testing"
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/event"
	"boutline/internal/features/pool"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"

	"github.com/google/uuid"
)

var testNow = time.Date(2026, time.December, 7, 12, 0, 0, 0, time.UTC)

func planFor(t *testing.T, scenario Scenario, adminID, refereeID uuid.UUID) ScenarioPlan {
	t.Helper()

	plan, err := PlanScenario(PlanInput{Scenario: scenario, AdminID: adminID, RefereeID: refereeID, Code: "ABC234", Now: testNow})
	if err != nil {
		t.Fatalf("plan %s: %v", scenario, err)
	}

	return plan
}

func countByStatus(bouts []bout.Bout) map[bout.BoutStatus]int {
	counts := map[bout.BoutStatus]int{}
	for _, b := range bouts {
		counts[b.Status]++
	}

	return counts
}

func touchSums(plan ScenarioPlan) map[[2]uuid.UUID]int {
	sums := map[[2]uuid.UUID]int{}
	for _, s := range plan.Scorings {
		sums[[2]uuid.UUID{s.BoutID, s.CompetitorID}] += s.Points
	}

	return sums
}

func TestPlanScenarioShape(t *testing.T) {
	tests := []struct {
		scenario       Scenario
		status         tournament.TournamentStatus
		eventStatus    event.EventStatus
		checkedIn      int
		pools          int
		bouts          int
		ended          int
		hasTableau     bool
		focusIsPool    bool
		wantName       string
		wantFocusRound int
		wantFocusSlot  int
	}{
		{ScenarioCreated, tournament.TournamentStatusPending, event.EventStatusUpcoming, 20, 0, 0, 0, false, false, "Demo · Not started · ABC234", 0, 0},
		{ScenarioPoolsStarted, tournament.TournamentStatusActive, event.EventStatusActive, 24, 4, 60, 12, false, true, "Demo · Pools underway · ABC234", 0, 4},
		{ScenarioPoolsOneLeft, tournament.TournamentStatusActive, event.EventStatusActive, 24, 4, 60, 59, false, true, "Demo · Last pool bout · ABC234", 0, 15},
		{ScenarioDEStarted, tournament.TournamentStatusActive, event.EventStatusActive, 24, 4, 69, 62, true, false, "Demo · Tableau drawn · ABC234", 16, 3},
		{ScenarioDEFinal, tournament.TournamentStatusActive, event.EventStatusActive, 24, 4, 75, 74, true, false, "Demo · Final to fence · ABC234", 2, 1},
	}
	for _, tt := range tests {
		t.Run(string(tt.scenario), func(t *testing.T) {
			plan := planFor(t, tt.scenario, uuid.New(), uuid.New())

			if plan.Tournament.Name != tt.wantName || plan.Tournament.Status != tt.status {
				t.Errorf("tournament = %q (%s), want %q (%s)", plan.Tournament.Name, plan.Tournament.Status, tt.wantName, tt.status)
			}
			if plan.Event.Status != tt.eventStatus || (plan.Event.StartedAt != nil) != (tt.eventStatus == event.EventStatusActive) {
				t.Errorf("event = %s started %v, want %s", plan.Event.Status, plan.Event.StartedAt, tt.eventStatus)
			}
			if plan.Tournament.StartedAt != nil && plan.Event.StartedAt != nil && plan.Event.StartedAt.Before(*plan.Tournament.StartedAt) {
				t.Errorf("event started %v before its tournament %v", plan.Event.StartedAt, plan.Tournament.StartedAt)
			}
			if plan.Tournament.Visibility != tournament.TournamentVisibilityPrivate {
				t.Errorf("visibility = %s, want private", plan.Tournament.Visibility)
			}
			checkedIn := 0
			for _, c := range plan.Competitors {
				if c.CheckedInAt != nil {
					checkedIn++
				}
			}
			if len(plan.Competitors) != 24 || checkedIn != tt.checkedIn {
				t.Errorf("competitors = %d with %d checked in, want 24 with %d", len(plan.Competitors), checkedIn, tt.checkedIn)
			}
			if len(plan.Pools) != tt.pools || len(plan.Bouts) != tt.bouts || countByStatus(plan.Bouts)[bout.BoutStatusEnded] != tt.ended {
				t.Errorf("pools/bouts/ended = %d/%d/%d, want %d/%d/%d",
					len(plan.Pools), len(plan.Bouts), countByStatus(plan.Bouts)[bout.BoutStatusEnded], tt.pools, tt.bouts, tt.ended)
			}
			if (plan.PoolStage != nil) != (tt.pools > 0) || (plan.DirectElimination != nil) != tt.hasTableau || plan.ConfirmPoolStage != tt.hasTableau {
				t.Errorf("stage/tableau/confirm = %v/%v/%v", plan.PoolStage != nil, plan.DirectElimination != nil, plan.ConfirmPoolStage)
			}
			if (plan.Focus.PoolID != nil) != tt.focusIsPool || (plan.Focus.BoutID != nil) != (tt.bouts > 0) {
				t.Errorf("focus = %+v", plan.Focus)
			}
			assertFocus(t, plan, tt.wantFocusRound, tt.wantFocusSlot)
		})
	}
}

// assertFocus checks the focus bout is upcoming and sits at slot (in the round of that size, 0 for a pool bout).
func assertFocus(t *testing.T, plan ScenarioPlan, round, slot int) {
	t.Helper()
	if plan.Focus.BoutID == nil {
		return
	}

	i := slices.IndexFunc(plan.Bouts, func(b bout.Bout) bool { return b.ID == *plan.Focus.BoutID })
	if i < 0 {
		t.Fatal("focus bout is not in the plan")
	}
	b := plan.Bouts[i]
	gotRound := 0
	if b.RoundSize != nil {
		gotRound = *b.RoundSize
	}
	if b.Status != bout.BoutStatusUpcoming || gotRound != round || *b.Slot != slot {
		t.Errorf("focus bout = %s round %d slot %d, want upcoming round %d slot %d", b.Status, gotRound, *b.Slot, round, slot)
	}
	if b.PoolID != nil && b.PoolID.String() != plan.Focus.PoolID.String() {
		t.Errorf("focus pool = %v, want the focus bout's pool %v", plan.Focus.PoolID, b.PoolID)
	}
}

func TestPlanScenarioBouts(t *testing.T) {
	for _, scenario := range []Scenario{ScenarioPoolsStarted, ScenarioPoolsOneLeft, ScenarioDEStarted, ScenarioDEFinal} {
		t.Run(string(scenario), func(t *testing.T) {
			refereeID := uuid.New()
			plan := planFor(t, scenario, uuid.New(), refereeID)
			sums := touchSums(plan)

			boutsWithTouches := map[uuid.UUID]bool{}
			for _, s := range plan.Scorings {
				boutsWithTouches[s.BoutID] = true
			}

			var lastEnd time.Time
			for _, b := range plan.Bouts {
				if b.Status == bout.BoutStatusUpcoming {
					if b.StartedAt != nil || b.CompletedAt != nil || b.RefereeID != nil || b.RefereeMode != nil || boutsWithTouches[b.ID] {
						t.Errorf("upcoming bout %s has times, a referee or touches", b.ID)
					}
					continue
				}

				score1, score2 := sums[[2]uuid.UUID{b.ID, b.Competitor1ID}], sums[[2]uuid.UUID{b.ID, b.Competitor2ID}]
				winner, loser := max(score1, score2), min(score1, score2)
				if winner != b.PointsToWin || loser >= b.PointsToWin {
					t.Errorf("bout %s scored %d-%d, want one side on %d and the other below", b.ID, score1, score2, b.PointsToWin)
				}
				if b.RefereeID == nil || *b.RefereeID != refereeID || b.RefereeMode == nil || *b.RefereeMode != bout.RefereeModeUntimed {
					t.Errorf("ended bout %s referee/mode = %v/%v", b.ID, b.RefereeID, b.RefereeMode)
				}
				if b.StartedAt == nil || b.CompletedAt == nil || !b.StartedAt.Before(*b.CompletedAt) || b.CompletedAt.After(testNow) {
					t.Errorf("ended bout %s times = %v..%v, want start < end <= now", b.ID, b.StartedAt, b.CompletedAt)
				}
				if b.CompletedAt != nil && b.CompletedAt.After(lastEnd) {
					lastEnd = *b.CompletedAt
				}
			}
			if want := testNow.Add(-lastBoutAgo); !lastEnd.Equal(want) {
				t.Errorf("last bout ended %v, want %v", lastEnd, want)
			}

			var previous time.Time
			for _, s := range plan.Scorings {
				if s.CreatedBy != refereeID || s.Points != 1 || !s.CreatedAt.After(previous) {
					t.Fatalf("scoring %+v is not a referee touch after the one before it", s)
				}
				previous = s.CreatedAt
			}
		})
	}
}

func TestPlanScenarioPoolsSeatSixDistinctFencers(t *testing.T) {
	plan := planFor(t, ScenarioPoolsStarted, uuid.New(), uuid.New())

	fencers := map[uuid.UUID]map[uuid.UUID]bool{}
	for _, b := range plan.Bouts {
		if fencers[*b.PoolID] == nil {
			fencers[*b.PoolID] = map[uuid.UUID]bool{}
		}
		fencers[*b.PoolID][b.Competitor1ID] = true
		fencers[*b.PoolID][b.Competitor2ID] = true
	}
	for _, p := range plan.Pools {
		if len(fencers[p.ID]) != 6 || p.RefereeID != nil || p.StartedAt == nil {
			t.Errorf("pool %d has %d fencers, referee %v, started %v; want 6, none, set", p.Number, len(fencers[p.ID]), p.RefereeID, p.StartedAt)
		}
	}
}

func TestPlanScenarioTableau(t *testing.T) {
	plan := planFor(t, ScenarioDEFinal, uuid.New(), uuid.New())

	var poolBouts []bout.Bout
	rounds := map[int]map[int]bout.Bout{}
	for _, b := range plan.Bouts {
		if b.PoolID != nil {
			poolBouts = append(poolBouts, b)
			continue
		}
		if rounds[*b.RoundSize] == nil {
			rounds[*b.RoundSize] = map[int]bout.Bout{}
		}
		rounds[*b.RoundSize][*b.Slot] = b
	}

	ids := make([]uuid.UUID, len(plan.Competitors))
	for i, c := range plan.Competitors {
		ids[i] = c.ID
	}
	ranking := pool.RankPoolStage(ids, poolSheetRows(poolBouts, plan.Scorings))
	if ranking[15].Standing.Place == ranking[16].Standing.Place {
		t.Fatalf("places tie at the cut line (%d), change demoSeed", ranking[15].Standing.Place)
	}
	wantEntries := map[uuid.UUID]bool{}
	for _, r := range ranking[:16] {
		wantEntries[r.CompetitorID] = true
	}
	if len(plan.Entries) != 16 {
		t.Fatalf("entries = %d, want 16", len(plan.Entries))
	}
	for _, e := range plan.Entries {
		if !wantEntries[e.CompetitorID] {
			t.Errorf("entry %s is not in the top 16 of the pool ranking", e.CompetitorID)
		}
	}

	sums := touchSums(plan)
	winner := func(b bout.Bout) uuid.UUID {
		if sums[[2]uuid.UUID{b.ID, b.Competitor1ID}] > sums[[2]uuid.UUID{b.ID, b.Competitor2ID}] {
			return b.Competitor1ID
		}
		return b.Competitor2ID
	}
	if len(rounds[16]) != 8 {
		t.Errorf("round of 16 has %d bouts, want 8 with no byes", len(rounds[16]))
	}
	for size := 8; size >= 2; size /= 2 {
		for slot, b := range rounds[size] {
			top, bottom := rounds[size*2][2*slot-1], rounds[size*2][2*slot]
			if b.Competitor1ID != winner(top) || b.Competitor2ID != winner(bottom) {
				t.Errorf("round of %d slot %d is not fenced by the winners of its feeders", size, slot)
			}
		}
	}
}

func TestPlanScenarioIsRepeatable(t *testing.T) {
	scoresOf := func(plan ScenarioPlan) [][4]int {
		strength := map[uuid.UUID]int{}
		for i, c := range plan.Competitors {
			strength[c.ID] = i
		}
		sums := touchSums(plan)
		var scores [][4]int
		for _, b := range plan.Bouts {
			scores = append(scores, [4]int{
				strength[b.Competitor1ID], strength[b.Competitor2ID],
				sums[[2]uuid.UUID{b.ID, b.Competitor1ID}], sums[[2]uuid.UUID{b.ID, b.Competitor2ID}],
			})
		}
		return scores
	}

	first := planFor(t, ScenarioDEStarted, uuid.New(), uuid.New())
	second := planFor(t, ScenarioDEStarted, uuid.New(), uuid.New())
	if !slices.Equal(scoresOf(first), scoresOf(second)) {
		t.Error("two plans of one scenario fenced different bouts or scored them differently")
	}
	if first.Tournament.ID == second.Tournament.ID {
		t.Error("two plans share a tournament id")
	}
}

func TestPlanScenarioMemberships(t *testing.T) {
	adminID, refereeID := uuid.New(), uuid.New()
	tests := []struct {
		name      string
		refereeID uuid.UUID
		want      map[uuid.UUID]tournamentuser.TournamentUserRole
	}{
		{"separate referee", refereeID, map[uuid.UUID]tournamentuser.TournamentUserRole{
			adminID:   tournamentuser.TournamentUserRoleAdmin,
			refereeID: tournamentuser.TournamentUserRoleReferee,
		}},
		{"caller is the referee", adminID, map[uuid.UUID]tournamentuser.TournamentUserRole{
			adminID: tournamentuser.TournamentUserRoleAdmin,
		}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			plan := planFor(t, ScenarioCreated, adminID, tt.refereeID)

			got := map[uuid.UUID]tournamentuser.TournamentUserRole{}
			for _, m := range plan.Tournament.Memberships {
				got[m.UserID] = m.Role
			}
			if len(got) != len(tt.want) || len(plan.Tournament.Memberships) != len(tt.want) {
				t.Fatalf("memberships = %v, want %v", got, tt.want)
			}
			for id, role := range tt.want {
				if got[id] != role {
					t.Errorf("role of %s = %q, want %q", id, got[id], role)
				}
			}
		})
	}
}

func TestPlanScenarioRejectsUnknownScenario(t *testing.T) {
	_, err := PlanScenario(PlanInput{Scenario: "fresh", AdminID: uuid.New(), RefereeID: uuid.New(), Code: "ABC234", Now: testNow})
	if err == nil {
		t.Fatal("PlanScenario accepted an unknown scenario")
	}
}
