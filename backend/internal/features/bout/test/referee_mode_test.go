package test

import (
	"net/http"
	"testing"

	"boutline/internal/features/bout"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSetRefereeMode(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		status     bout.BoutStatus
		stored     *bout.RefereeMode
		caller     uuid.UUID
		mode       bout.RefereeMode
		wantCode   int // 0 means saved
		wantDetail string
	}{
		{name: "records the choice on an upcoming bout", status: bout.BoutStatusUpcoming, caller: TestRefereeID, mode: bout.RefereeModeTimed},
		{name: "records the choice on an active bout", status: bout.BoutStatusActive, caller: TestRefereeID, mode: bout.RefereeModeResult},
		{
			name: "repeating the same choice succeeds", status: bout.BoutStatusActive, stored: ptr(bout.RefereeModeUntimed),
			caller: TestRefereeID, mode: bout.RefereeModeUntimed,
		},
		{
			name: "refuses a different choice once one is made", status: bout.BoutStatusActive, stored: ptr(bout.RefereeModeTimed),
			caller: TestRefereeID, mode: bout.RefereeModeUntimed,
			wantCode: http.StatusConflict, wantDetail: "how to referee this bout has already been chosen",
		},
		{
			name: "refuses an ended bout", status: bout.BoutStatusEnded, caller: TestRefereeID, mode: bout.RefereeModeTimed,
			wantCode: http.StatusConflict, wantDetail: "an ended bout's referee mode can't be chosen",
		},
		{
			name: "refuses a referee who isn't assigned", status: bout.BoutStatusActive, caller: TestOtherRefereeID, mode: bout.RefereeModeTimed,
			wantCode: http.StatusForbidden, wantDetail: "only the bout's assigned referee can start, score or end it",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededBout(tt.status, uuid.New())
			stored.RefereeMode = tt.stored
			repo := NewFakeBoutRepository(stored)
			service := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID))

			out, err := service.SetRefereeMode(callerCtx(t, false, tt.caller), &bout.BoutRefereeModeInput{
				ID: stored.ID.String(), Body: bout.BoutRefereeModeBody{RefereeMode: tt.mode},
			})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, tt.stored, repo.Bouts[stored.ID].RefereeMode)
				return
			}
			require.NoError(t, err)
			assert.Equal(t, &tt.mode, out.Body.RefereeMode)
		})
	}
}
