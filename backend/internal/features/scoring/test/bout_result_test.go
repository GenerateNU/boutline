package test

import (
	"net/http"
	"testing"

	"boutline/internal/features/bout"
	"boutline/internal/features/scoring"
	"boutline/internal/features/tournament"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestRecordBoutResult(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		status     bout.BoutStatus
		tournament tournament.TournamentStatus // empty means active
		seeded     bool                        // a live touch is already recorded
		caller     uuid.UUID
		score      [2]int
		wantCode   int // 0 means recorded
		wantDetail string
		wantRows   map[uuid.UUID]int
	}{
		{
			name: "records a win on touches", status: bout.BoutStatusUpcoming, caller: TestRefereeID, score: [2]int{5, 3},
			wantRows: map[uuid.UUID]int{TestFencer1ID: 5, TestFencer2ID: 3},
		},
		{
			name: "records a win at time short of the target", status: bout.BoutStatusActive, caller: TestRefereeID, score: [2]int{2, 4},
			wantRows: map[uuid.UUID]int{TestFencer1ID: 2, TestFencer2ID: 4},
		},
		{
			name: "stores no row for a side that didn't score", status: bout.BoutStatusUpcoming, caller: TestRefereeID, score: [2]int{0, 5},
			wantRows: map[uuid.UUID]int{TestFencer2ID: 5},
		},
		{
			name: "refuses a tie", status: bout.BoutStatusUpcoming, caller: TestRefereeID, score: [2]int{3, 3},
			wantCode: http.StatusBadRequest, wantDetail: "a bout can't end tied",
		},
		{
			name: "refuses a score past the target", status: bout.BoutStatusUpcoming, caller: TestRefereeID, score: [2]int{6, 2},
			wantCode: http.StatusBadRequest, wantDetail: "a score can't be more than the bout's 5",
		},
		{
			name: "refuses an ended bout", status: bout.BoutStatusEnded, caller: TestRefereeID, score: [2]int{5, 3},
			wantCode: http.StatusConflict, wantDetail: "the bout has already ended",
		},
		{
			name: "refuses a pending tournament", status: bout.BoutStatusUpcoming, tournament: tournament.TournamentStatusPending,
			caller: TestRefereeID, score: [2]int{5, 3},
			wantCode: http.StatusConflict, wantDetail: "results can only be recorded in an active tournament",
		},
		{
			name: "refuses an ended tournament", status: bout.BoutStatusUpcoming, tournament: tournament.TournamentStatusEnded,
			caller: TestRefereeID, score: [2]int{5, 3},
			wantCode: http.StatusConflict, wantDetail: "results can only be recorded in an active tournament",
		},
		{
			name: "records in an active tournament", status: bout.BoutStatusUpcoming, tournament: tournament.TournamentStatusActive,
			caller: TestRefereeID, score: [2]int{5, 3},
			wantRows: map[uuid.UUID]int{TestFencer1ID: 5, TestFencer2ID: 3},
		},
		{
			name: "refuses a bout that already has touches", status: bout.BoutStatusActive, seeded: true, caller: TestRefereeID,
			score:    [2]int{5, 3},
			wantCode: http.StatusConflict, wantDetail: "the bout already has touches or has ended; finish it on the referee screen",
		},
		{
			name: "refuses someone who isn't the bout's referee", status: bout.BoutStatusUpcoming, caller: TestAdminID, score: [2]int{5, 3},
			wantCode: http.StatusForbidden, wantDetail: notAssignedDetail,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			bouts := NewTestBouts()
			stored := bouts.Bouts[TestBoutID]
			stored.Status = tt.status
			bouts.Bouts[TestBoutID] = stored
			var seed []scoring.Scoring
			if tt.seeded {
				seed = append(seed, seeded(1, TestBoutID))
			}
			repo := NewFakeScoringRepository(seed...)
			if tt.tournament != "" {
				repo.TournamentStatuses[TestBoutID] = tt.tournament
			}
			service := scoring.NewScoringService(repo, bouts, NewTestMemberships())

			out, err := service.RecordBoutResult(callerCtx(t, tt.caller), &scoring.BoutResultInput{
				ID:   TestBoutID.String(),
				Body: scoring.BoutResultBody{Competitor1Score: tt.score[0], Competitor2Score: tt.score[1]},
			})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Len(t, repo.Scores, len(seed))
				return
			}
			require.NoError(t, err)
			got := map[uuid.UUID]int{}
			for _, row := range repo.Scores {
				assert.Equal(t, scoring.ScoringKindTouch, row.Kind)
				assert.Equal(t, tt.caller, row.CreatedBy)
				got[row.CompetitorID] = row.Points
			}
			assert.Equal(t, tt.wantRows, got)
			assert.Len(t, out.Body.Data, len(tt.wantRows))
		})
	}
}
