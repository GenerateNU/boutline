package test

import (
	"math/rand/v2"
	"net/http"
	"testing"

	"boutline/internal/features/bout"
	"boutline/internal/features/scoring"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const overtimeSeed = 7

func overtimeRNG() *rand.Rand { return rand.New(rand.NewPCG(overtimeSeed, overtimeSeed)) }

// seededAdvantage is the fencer the test RNG draws.
func seededAdvantage() uuid.UUID {
	if overtimeRNG().IntN(2) == 1 {
		return TestFencer2ID
	}

	return TestFencer1ID
}

func TestStartOvertime(t *testing.T) {
	t.Parallel()

	timed, untimed, result := bout.RefereeModeTimed, bout.RefereeModeUntimed, bout.RefereeModeResult
	unknownBout := uuid.New()
	tests := []struct {
		name        string
		mode        *bout.RefereeMode
		elapsedMs   int64
		status      bout.BoutStatus
		score1      int
		score2      int
		caller      uuid.UUID
		boutID      uuid.UUID // uuid.Nil means TestBoutID
		wantStatus  int
		wantMessage string
	}{
		{name: "a tied untimed bout starts", mode: &untimed, score1: 2, score2: 2, wantStatus: http.StatusOK},
		{name: "a bout with no mode counts as untimed", score1: 0, score2: 0, wantStatus: http.StatusOK},
		{name: "a timed bout starts at its limit", mode: &timed, elapsedMs: 180_000, score1: 3, score2: 3, wantStatus: http.StatusOK},
		{
			name: "a timed bout is refused before its limit", mode: &timed, elapsedMs: 179_999, score1: 3, score2: 3,
			wantStatus: http.StatusConflict, wantMessage: "overtime starts once the bout's time has run out",
		},
		{
			name: "a score that isn't tied is refused", mode: &untimed, score1: 3, score2: 2,
			wantStatus: http.StatusConflict, wantMessage: "overtime is only for a tied score",
		},
		{
			name: "a bout entered as a final score is refused", mode: &result,
			wantStatus: http.StatusConflict, wantMessage: "a bout entered as a final score has no overtime",
		},
		{
			name: "a bout that isn't active is refused", mode: &untimed, status: bout.BoutStatusUpcoming,
			wantStatus: http.StatusConflict, wantMessage: "overtime can only start while the bout is active",
		},
		{name: "a caller who isn't the referee is refused", mode: &untimed, caller: TestOutsiderID, wantStatus: http.StatusForbidden},
		{name: "an unknown bout is not found", mode: &untimed, boutID: unknownBout, wantStatus: http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			api, _ := newOvertimeAPI(t, func(match *bout.Bout) {
				match.RefereeMode, match.ClockElapsedMs = tt.mode, tt.elapsedMs
				if tt.status != "" {
					match.Status = tt.status
				}
			}, tt.score1, tt.score2)
			caller, boutID := tt.caller, tt.boutID
			if caller == uuid.Nil {
				caller = TestRefereeID
			}
			if boutID == uuid.Nil {
				boutID = TestBoutID
			}

			resp := api.PostCtx(callerCtx(t, caller), overtimePath(boutID))

			require.Equal(t, tt.wantStatus, resp.Code, "body: %s", resp.Body)
			if tt.wantMessage != "" {
				assert.Contains(t, resp.Body.String(), tt.wantMessage)
			}
			if tt.wantStatus == http.StatusOK {
				body := decodeBody(t, resp.Body.Bytes())
				assert.Equal(t, seededAdvantage().String(), body["advantage_competitor_id"])
				assert.NotNil(t, body["overtime_started_at"])
				assert.Equal(t, float64(0), body["clock_elapsed_ms"])
			}
		})
	}
}

func TestStartOvertimeIsIdempotent(t *testing.T) {
	t.Parallel()

	api, repo := newOvertimeAPI(t, func(match *bout.Bout) { match.ClockElapsedMs = 90_000 }, 1, 1)
	ctx := callerCtx(t, TestRefereeID)

	first := decodeBody(t, api.PostCtx(ctx, overtimePath(TestBoutID)).Body.Bytes())
	// Even once the tie is gone and the clock has moved, repeating returns the same bout.
	require.NoError(t, repo.CreateScoring(t.Context(), &scoring.Scoring{
		Kind: scoring.ScoringKindTouch, Points: 1, CompetitorID: TestFencer1ID, BoutID: TestBoutID,
	}))
	again := api.PostCtx(ctx, overtimePath(TestBoutID))

	require.Equal(t, http.StatusOK, again.Code, "body: %s", again.Body)
	second := decodeBody(t, again.Body.Bytes())
	assert.Equal(t, first["advantage_competitor_id"], second["advantage_competitor_id"])
	assert.Equal(t, first["overtime_started_at"], second["overtime_started_at"])
}

func TestStartOvertimeRejectsANonUUIDID(t *testing.T) {
	t.Parallel()

	api, _ := newOvertimeAPI(t, func(*bout.Bout) {}, 0, 0)

	resp := api.PostCtx(callerCtx(t, TestRefereeID), "/api/v1/bouts/not-a-uuid/overtime")

	assert.Equal(t, http.StatusUnprocessableEntity, resp.Code)
}

func overtimePath(boutID uuid.UUID) string { return "/api/v1/bouts/" + boutID.String() + "/overtime" }

// newOvertimeAPI seeds TestBoutID with the given live scores, after letting shape adjust the bout.
func newOvertimeAPI(t *testing.T, shape func(*bout.Bout), score1, score2 int) (humatest.TestAPI, *FakeScoringRepository) {
	t.Helper()

	bouts := NewTestBouts()
	match := bouts.Bouts[TestBoutID]
	shape(&match)
	bouts.Bouts[TestBoutID] = match

	repo := NewFakeScoringRepository()
	for competitor, points := range map[uuid.UUID]int{TestFencer1ID: score1, TestFencer2ID: score2} {
		if points > 0 {
			require.NoError(t, repo.CreateScoring(t.Context(), &scoring.Scoring{
				Kind: scoring.ScoringKindTouch, Points: points, CompetitorID: competitor, BoutID: TestBoutID,
			}))
		}
	}

	_, api := humatest.New(t)
	scoring.RegisterOvertimeService(api, scoring.NewOvertimeService(
		&FakeOvertimeRepository{Bouts: bouts, Scores: repo}, bouts, NewTestMemberships(), overtimeRNG))

	return api, repo
}
