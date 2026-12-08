package test

import (
	"net/http"
	"strconv"
	"testing"
	"time"

	"boutline/internal/features/event"
	"boutline/internal/features/scoring"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const doubleTouchPath = "/api/v1/scoring/double-touch"

// newDoubleTouchAPI seeds TestBoutID with the given live scores for fencers 1 and 2.
func newDoubleTouchAPI(t *testing.T, weapon *event.EventWeapon, score1, score2 int) humatest.TestAPI {
	t.Helper()

	repo := NewFakeScoringRepository()
	if weapon != nil {
		repo.Weapons[TestBoutID] = *weapon
	}
	for competitor, points := range map[uuid.UUID]int{TestFencer1ID: score1, TestFencer2ID: score2} {
		if points > 0 {
			require.NoError(t, repo.CreateScoring(t.Context(), &scoring.Scoring{
				Kind: scoring.ScoringKindTouch, Points: points, CompetitorID: competitor, BoutID: TestBoutID,
			}))
		}
	}

	_, api := humatest.New(t)
	scoring.RegisterScoringService(api, scoring.NewScoringService(repo, NewTestBouts(), NewTestMemberships()))

	return api
}

func doubleBody(boutID uuid.UUID) map[string]any {
	return map[string]any{"created_by": uuid.NewString(), "bout_id": boutID.String()}
}

func weaponPtr(w event.EventWeapon) *event.EventWeapon { return &w }

func liveTotals(t *testing.T, api humatest.TestAPI) (int, int) {
	t.Helper()

	body := decodeBody(t, api.Get("/api/v1/scoring/match/"+TestBoutID.String()).Body.Bytes())
	totals := map[string]int{}
	for _, row := range body["data"].([]any) {
		fields := row.(map[string]any)
		totals[fields["competitor_id"].(string)] += int(fields["points"].(float64))
	}

	return totals[TestFencer1ID.String()], totals[TestFencer2ID.String()]
}

func TestCreateDoubleTouch(t *testing.T) {
	t.Parallel()

	unknownBout := uuid.New()
	tests := []struct {
		name        string
		weapon      *event.EventWeapon
		caller      uuid.UUID
		boutID      uuid.UUID
		score1      int
		score2      int
		wantStatus  int
		wantMessage string
		wantTotals  [2]int
	}{
		{
			name: "épée 3-2 adds a point to each fencer", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestRefereeID, boutID: TestBoutID, score1: 3, score2: 2,
			wantStatus: http.StatusCreated, wantTotals: [2]int{4, 3},
		},
		{
			name: "4-3 brings one fencer to the target", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestRefereeID, boutID: TestBoutID, score1: 4, score2: 3,
			wantStatus: http.StatusCreated, wantTotals: [2]int{5, 4},
		},
		{
			name: "4-4 to 5 is annulled", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestRefereeID, boutID: TestBoutID, score1: 4, score2: 4,
			wantStatus: http.StatusConflict, wantMessage: "a double touch at 4-4 is annulled: both fencers can't win",
			wantTotals: [2]int{4, 4},
		},
		{
			name: "foil is refused", weapon: weaponPtr(event.EventWeaponFoil),
			caller: TestRefereeID, boutID: TestBoutID,
			wantStatus: http.StatusBadRequest, wantMessage: "a double touch is only allowed in épée",
		},
		{
			name: "sabre is refused", weapon: weaponPtr(event.EventWeaponSabre),
			caller: TestRefereeID, boutID: TestBoutID,
			wantStatus: http.StatusBadRequest, wantMessage: "a double touch is only allowed in épée",
		},
		{
			name: "a bout with no weapon is refused", weapon: nil,
			caller: TestRefereeID, boutID: TestBoutID,
			wantStatus: http.StatusBadRequest, wantMessage: "a double touch is only allowed in épée",
		},
		{
			name: "a caller who isn't the referee is refused", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestOutsiderID, boutID: TestBoutID, wantStatus: http.StatusForbidden,
		},
		{
			name: "an upcoming bout is refused", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestRefereeID, boutID: TestUpcomingBoutID,
			wantStatus: http.StatusConflict, wantMessage: "scores can only change while the bout is active",
		},
		{
			name: "an ended bout is refused", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestRefereeID, boutID: TestEndedBoutID,
			wantStatus: http.StatusConflict, wantMessage: "scores can only change while the bout is active",
		},
		{
			name: "an unknown bout is not found", weapon: weaponPtr(event.EventWeaponEpee),
			caller: TestRefereeID, boutID: unknownBout, wantStatus: http.StatusNotFound,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			api := newDoubleTouchAPI(t, tt.weapon, tt.score1, tt.score2)
			resp := api.PostCtx(callerCtx(t, tt.caller), doubleTouchPath, doubleBody(tt.boutID))

			require.Equal(t, tt.wantStatus, resp.Code, "body: %s", resp.Body)
			if tt.wantMessage != "" {
				assert.Contains(t, resp.Body.String(), tt.wantMessage)
			}
			if tt.wantStatus == http.StatusCreated {
				body := decodeBody(t, resp.Body.Bytes())
				rows := body["data"].([]any)
				require.Len(t, rows, 2)
				first, second := rows[0].(map[string]any), rows[1].(map[string]any)
				assert.NotNil(t, first["pair_id"])
				assert.Equal(t, first["pair_id"], second["pair_id"])
				assert.Equal(t, TestFencer1ID.String(), first["competitor_id"])
				assert.Equal(t, TestFencer2ID.String(), second["competitor_id"])
				assert.Equal(t, "double", first["kind"])
				assert.Equal(t, float64(2), body["total"])
			}
			if tt.wantStatus != http.StatusNotFound && tt.wantStatus != http.StatusForbidden && tt.weapon != nil {
				got1, got2 := liveTotals(t, api)
				assert.Equal(t, tt.wantTotals, [2]int{got1, got2})
			}
		})
	}
}

func TestDoubleTouchRevokeAndEdit(t *testing.T) {
	t.Parallel()

	api := newDoubleTouchAPI(t, weaponPtr(event.EventWeaponEpee), 1, 0)
	ctx := callerCtx(t, TestRefereeID)
	created := decodeBody(t, api.PostCtx(ctx, doubleTouchPath, doubleBody(TestBoutID)).Body.Bytes())
	rows := created["data"].([]any)
	row1ID := strconv.Itoa(int(rows[0].(map[string]any)["id"].(float64)))
	row2ID := strconv.Itoa(int(rows[1].(map[string]any)["id"].(float64)))

	t.Run("editing a double is refused", func(t *testing.T) {
		resp := api.PatchCtx(ctx, "/api/v1/scoring/"+row1ID, map[string]any{"points": 2})

		require.Equal(t, http.StatusConflict, resp.Code, "body: %s", resp.Body)
		assert.Contains(t, resp.Body.String(), "a double touch can't be edited; undo it and record it again")
	})

	t.Run("history shows one entry", func(t *testing.T) {
		out := decodeBody(t, api.GetCtx(ctx, "/api/v1/scoring/match/"+TestBoutID.String()+"/history").Body.Bytes())

		entries := out["data"].([]any)
		require.Len(t, entries, 2)
		double := entries[0].(map[string]any)
		assert.Equal(t, "double", double["kind"])
		assert.Equal(t, TestFencer1ID.String(), double["competitor_id"])
		assert.Nil(t, double["carded_competitor_id"])
		assert.Equal(t, float64(1), double["points"])
		assert.Equal(t, float64(2), double["competitor_1_score"])
		assert.Equal(t, float64(1), double["competitor_2_score"])
	})

	t.Run("revoking one row revokes both and a second revoke conflicts", func(t *testing.T) {
		revoke := map[string]any{"revoked_by": uuid.NewString()}

		resp := api.PostCtx(ctx, "/api/v1/scoring/"+row2ID+"/revoke", revoke)
		require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
		assert.Equal(t, row2ID, strconv.Itoa(int(decodeBody(t, resp.Body.Bytes())["id"].(float64))))

		got1, got2 := liveTotals(t, api)
		assert.Equal(t, [2]int{1, 0}, [2]int{got1, got2})

		for _, id := range []string{row1ID, row2ID} {
			again := api.PostCtx(ctx, "/api/v1/scoring/"+id+"/revoke", revoke)
			require.Equal(t, http.StatusConflict, again.Code, "body: %s", again.Body)
			assert.Contains(t, again.Body.String(), "score has already been revoked")
		}
	})

	t.Run("a revoked pair is not counted by later history entries", func(t *testing.T) {
		resp := api.PostCtx(ctx, doubleTouchPath, doubleBody(TestBoutID))
		require.Equal(t, http.StatusCreated, resp.Code, "body: %s", resp.Body)

		out := decodeBody(t, api.GetCtx(ctx, "/api/v1/scoring/match/"+TestBoutID.String()+"/history").Body.Bytes())

		entries := out["data"].([]any)
		require.Len(t, entries, 3)
		newest, revoked := entries[0].(map[string]any), entries[1].(map[string]any)
		assert.Equal(t, [2]float64{2, 1}, [2]float64{newest["competitor_1_score"].(float64), newest["competitor_2_score"].(float64)})
		assert.NotNil(t, revoked["revoked_at"])
		assert.Equal(t, [2]float64{2, 1}, [2]float64{revoked["competitor_1_score"].(float64), revoked["competitor_2_score"].(float64)})
	})
}

func TestDoubleTouchRefusedInOvertime(t *testing.T) {
	t.Parallel()

	api := newDoubleTouchAPI(t, weaponPtr(event.EventWeaponEpee), 1, 1)
	_, overtimeAPI := humatest.New(t)
	bouts := NewTestBouts()
	match := bouts.Bouts[TestBoutID]
	started := time.Now()
	match.OvertimeStartedAt, match.AdvantageCompetitorID = &started, &TestFencer1ID
	bouts.Bouts[TestBoutID] = match
	repo := NewFakeScoringRepository()
	repo.Weapons[TestBoutID] = event.EventWeaponEpee
	scoring.RegisterScoringService(overtimeAPI, scoring.NewScoringService(repo, bouts, NewTestMemberships()))

	resp := overtimeAPI.PostCtx(callerCtx(t, TestRefereeID), doubleTouchPath, doubleBody(TestBoutID))

	require.Equal(t, http.StatusConflict, resp.Code, "body: %s", resp.Body)
	assert.Contains(t, resp.Body.String(), "no double touches in overtime")
	assert.Empty(t, repo.Scores)
	assert.Equal(t, http.StatusCreated, api.PostCtx(callerCtx(t, TestRefereeID), doubleTouchPath, doubleBody(TestBoutID)).Code,
		"the same bout before overtime still takes a double")
}
