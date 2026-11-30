package test

import (
	"net/http"
	"testing"

	"boutline/internal/features/bout"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSetBoutTiming(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		status     bout.BoutStatus
		stored     *bool
		caller     uuid.UUID
		timed      bool
		wantCode   int // 0 means saved
		wantDetail string
	}{
		{name: "records the first choice on an upcoming bout", status: bout.BoutStatusUpcoming, caller: TestRefereeID, timed: true},
		{name: "switches an active bout to untimed", status: bout.BoutStatusActive, stored: ptr(true), caller: TestRefereeID, timed: false},
		{
			name: "refuses an ended bout", status: bout.BoutStatusEnded, stored: ptr(true), caller: TestRefereeID, timed: false,
			wantCode: http.StatusConflict, wantDetail: "an ended bout's timing can't change",
		},
		{
			name: "refuses a referee who isn't assigned", status: bout.BoutStatusActive, caller: TestOtherRefereeID, timed: true,
			wantCode: http.StatusForbidden, wantDetail: "only the bout's assigned referee can start, score or end it",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededBout(tt.status, uuid.New())
			stored.Timed = tt.stored
			repo := NewFakeBoutRepository(stored)
			service := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID))

			out, err := service.SetBoutTiming(callerCtx(t, false, tt.caller), &bout.BoutTimingInput{
				ID: stored.ID.String(), Body: bout.BoutTimingBody{Timed: tt.timed},
			})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, tt.stored, repo.Bouts[stored.ID].Timed)
				return
			}
			require.NoError(t, err)
			assert.Equal(t, &tt.timed, out.Body.Timed)
		})
	}
}
