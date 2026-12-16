package test

import (
	"net/http"
	"testing"
	"time"

	"boutline/internal/features/bout"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSaveBoutClock(t *testing.T) {
	t.Parallel()

	recordedAt := time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)

	tests := []struct {
		name       string
		status     bout.BoutStatus
		limit      *int
		overtime   bool
		de         bool
		stored     int64
		storedAt   *time.Time // nil means never saved
		caller     uuid.UUID
		elapsedMs  int64
		wantCode   int // 0 means saved
		wantDetail string
		wantStored int64
	}{
		{name: "saves the elapsed time", status: bout.BoutStatusActive, caller: TestRefereeID, elapsedMs: 42_000, wantStored: 42_000},
		{
			name: "winds the clock back with a newer save", status: bout.BoutStatusActive, stored: 50_000,
			storedAt: ptr(recordedAt.Add(-time.Second)), caller: TestRefereeID, elapsedMs: 40_000, wantStored: 40_000,
		},
		{
			name: "ignores a save recorded before the stored one", status: bout.BoutStatusActive, stored: 50_000,
			storedAt: ptr(recordedAt.Add(time.Second)), caller: TestRefereeID, elapsedMs: 60_000, wantStored: 50_000,
		},
		{
			name: "ignores a repeated save", status: bout.BoutStatusActive, stored: 50_000,
			storedAt: ptr(recordedAt), caller: TestRefereeID, elapsedMs: 60_000, wantStored: 50_000,
		},
		{
			name: "accepts exactly the time limit", status: bout.BoutStatusActive, limit: ptr(180),
			caller: TestRefereeID, elapsedMs: 180_000, wantStored: 180_000,
		},
		{
			name: "refuses more than the time limit", status: bout.BoutStatusActive, limit: ptr(180),
			caller: TestRefereeID, elapsedMs: 180_001,
			wantCode: http.StatusBadRequest, wantDetail: "elapsed_ms must not exceed the bout's time limit",
		},
		{
			name: "accepts exactly the default limit without a time limit", status: bout.BoutStatusActive,
			caller: TestRefereeID, elapsedMs: 180_000, wantStored: 180_000,
		},
		{
			name: "refuses more than the default limit without a time limit", status: bout.BoutStatusActive,
			caller: TestRefereeID, elapsedMs: 180_001,
			wantCode: http.StatusBadRequest, wantDetail: "elapsed_ms must not exceed the bout's time limit",
		},
		{
			name: "accepts the DE default limit without a time limit", status: bout.BoutStatusActive, de: true,
			caller: TestRefereeID, elapsedMs: 540_000, wantStored: 540_000,
		},
		{
			name: "refuses more than the DE default limit without a time limit", status: bout.BoutStatusActive, de: true,
			caller: TestRefereeID, elapsedMs: 540_001,
			wantCode: http.StatusBadRequest, wantDetail: "elapsed_ms must not exceed the bout's time limit",
		},
		{
			name: "accepts exactly the overtime minute", status: bout.BoutStatusActive, limit: ptr(180), overtime: true,
			caller: TestRefereeID, elapsedMs: 60_000, wantStored: 60_000,
		},
		{
			name: "refuses more than the overtime minute", status: bout.BoutStatusActive, limit: ptr(180), overtime: true,
			caller: TestRefereeID, elapsedMs: 60_001,
			wantCode: http.StatusBadRequest, wantDetail: "elapsed_ms must not exceed the bout's time limit",
		},
		{
			name: "refuses an upcoming bout", status: bout.BoutStatusUpcoming, caller: TestRefereeID, elapsedMs: 1_000,
			wantCode: http.StatusConflict, wantDetail: "only an active bout's clock can be saved",
		},
		{
			name: "refuses an ended bout", status: bout.BoutStatusEnded, caller: TestRefereeID, elapsedMs: 1_000,
			wantCode: http.StatusConflict, wantDetail: "only an active bout's clock can be saved",
		},
		{
			name: "refuses a referee who isn't assigned", status: bout.BoutStatusActive, caller: TestOtherRefereeID, elapsedMs: 1_000,
			wantCode: http.StatusForbidden, wantDetail: "only the bout's assigned referee can start, score or end it",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stored := seededBout(tt.status, uuid.New())
			stored.TimeLimitSeconds = tt.limit
			if tt.de {
				stored.DirectEliminationID = ptr(uuid.New())
			}
			if tt.overtime {
				stored.OvertimeStartedAt = ptr(recordedAt)
				stored.AdvantageCompetitorID = &stored.Competitor1ID
			}
			stored.ClockElapsedMs = tt.stored
			stored.ClockRecordedAt = tt.storedAt
			repo := NewFakeBoutRepository(stored)
			service := bout.NewBoutService(repo, NewFakeTournamentLookup(), NewFakePoolLookup(nil), staffOf(stored.TournamentID))

			out, err := service.SaveBoutClock(callerCtx(t, false, tt.caller), &bout.BoutClockInput{
				ID: stored.ID.String(), Body: bout.BoutClockBody{ElapsedMs: tt.elapsedMs, RecordedAt: recordedAt},
			})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Equal(t, tt.stored, repo.Bouts[stored.ID].ClockElapsedMs)
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.wantStored, out.Body.ClockElapsedMs)
		})
	}
}

func TestClockLimitMs(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name string
		bout bout.Bout
		want int64
	}{
		{name: "no placement, no limit", bout: bout.Bout{}, want: 180_000},
		{name: "pool bout, no limit", bout: bout.Bout{PoolID: ptr(uuid.New())}, want: 180_000},
		{name: "DE bout, no limit", bout: bout.Bout{DirectEliminationID: ptr(uuid.New())}, want: 540_000},
		{name: "DE bout with a limit", bout: bout.Bout{DirectEliminationID: ptr(uuid.New()), TimeLimitSeconds: ptr(300)}, want: 300_000},
		{name: "pool bout with a limit", bout: bout.Bout{PoolID: ptr(uuid.New()), TimeLimitSeconds: ptr(300)}, want: 300_000},
		{
			name: "DE bout in overtime",
			bout: bout.Bout{DirectEliminationID: ptr(uuid.New()), OvertimeStartedAt: ptr(time.Now())}, want: 60_000,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			assert.Equal(t, tt.want, tt.bout.ClockLimitMs())
		})
	}
}
