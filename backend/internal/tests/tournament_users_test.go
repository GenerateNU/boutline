package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestListTournamentUsersAgainstRealDatabase(t *testing.T) {
	app := testkit.GetDBTestApp(t)

	tests := []struct {
		name          string
		query         map[string]string
		wantTotal     float64
		wantLastNames []string
	}{
		{
			name:          "role referee lists only the referees",
			query:         map[string]string{"role": "referee"},
			wantTotal:     8,
			wantLastNames: []string{"Lee", "Rivera", "Brooks", "Rossi", "Okafor", "Fischer", "Mensah", "Haddad"},
		},
		{
			name:          "a misspelled name still matches",
			query:         map[string]string{"role": "referee", "q": "Jordam"},
			wantLastNames: []string{"Lee"},
		},
		{
			name:          "no filters lists admins and referees",
			query:         map[string]string{},
			wantTotal:     10,
			wantLastNames: []string{"Morgan", "Kim", "Lee", "Rivera", "Brooks", "Rossi", "Okafor", "Fischer", "Mensah", "Haddad"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			tt.query["limit"] = "100"
			body := testkit.New(t).
				Request(testkit.Request{
					App:     app,
					Route:   "/api/v1/tournaments/" + fallOpen2026 + "/users",
					Method:  testkit.GET,
					Query:   tt.query,
					Headers: authHeaders(t, searchTestUserID),
				}).
				AssertStatus(http.StatusOK).
				GetBody()

			rows, ok := body["data"].([]any)
			require.True(t, ok, "data field is not an array")

			lastNames := make([]string, 0, len(rows))
			for _, raw := range rows {
				row, ok := raw.(map[string]any)
				require.True(t, ok)
				assert.NotEmpty(t, row["first_name"])
				assert.NotContains(t, row, "email")
				lastNames = append(lastNames, row["last_name"].(string))
			}

			assert.Subset(t, lastNames, tt.wantLastNames)
			if tt.wantTotal != 0 {
				assert.Equal(t, tt.wantTotal, body["total"])
				assert.Len(t, lastNames, len(tt.wantLastNames))
			}
		})
	}
}

// The seed has Jordan Lee running Senior Mixed Épée's Pool 1 with an active bout.
// Other tests add pools for Sam Rivera, so only Lee's row is stable.
func TestListTournamentUsersShowsWhatARefereeIsRunning(t *testing.T) {
	app := testkit.GetDBTestApp(t)
	const (
		mixedEpee  = "c0000000-0000-4000-8000-000000000001"
		poolOne    = "f1000000-0000-4000-8000-000000000001"
		activeBout = "e0000000-0000-4000-8000-000000000005"
	)

	tests := []struct {
		name  string
		query map[string]string
	}{
		{name: "by name", query: map[string]string{"role": "referee", "q": "Jordan Lee"}},
		{name: "by status", query: map[string]string{"role": "referee", "status": "occupied"}},
		{name: "by event", query: map[string]string{"role": "referee", "event": mixedEpee}},
		{name: "by pool", query: map[string]string{"role": "referee", "pool": poolOne}},
		{name: "by bout", query: map[string]string{"role": "referee", "bout": activeBout}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			body := testkit.New(t).
				Request(testkit.Request{
					App:     app,
					Route:   "/api/v1/tournaments/" + fallOpen2026 + "/users",
					Method:  testkit.GET,
					Query:   tt.query,
					Headers: authHeaders(t, searchTestUserID),
				}).
				AssertStatus(http.StatusOK).
				GetBody()

			rows, ok := body["data"].([]any)
			require.True(t, ok, "data field is not an array")

			var lee map[string]any
			for _, raw := range rows {
				row, ok := raw.(map[string]any)
				require.True(t, ok)
				if row["last_name"] == "Lee" {
					lee = row
				}
			}
			require.NotNil(t, lee, "Lee is missing from %v", rows)

			assert.Equal(t, "occupied", lee["status"])
			assert.NotContains(t, lee, "occupied")
			assignment, ok := lee["assignment"].(map[string]any)
			require.True(t, ok, "assignment is not an object")
			assert.Equal(t, "active", assignment["bout_status"])
			assert.Equal(t, activeBout, assignment["bout_id"])
			assert.Equal(t, float64(1), assignment["pool_number"])
			assert.Equal(t, float64(5), assignment["bout_number"])
			assert.Equal(t, float64(6), assignment["bout_count"])
			assert.Equal(t, "Strip 1", assignment["strip"])
			assert.Nil(t, assignment["round_size"])
			fencers, ok := assignment["fencers"].([]any)
			require.True(t, ok)
			assert.Len(t, fencers, 2)
		})
	}
}

func TestGetCallerTournamentRoleAgainstRealDatabase(t *testing.T) {
	app := testkit.GetDBTestApp(t)

	tests := []struct {
		name       string
		headers    map[string]string
		wantStatus int
		wantRole   any
	}{
		{name: "an admin reads admin", headers: authHeaders(t, uuid.MustParse(alexMorgan)), wantStatus: http.StatusOK, wantRole: "admin"},
		{name: "a referee reads referee", headers: authHeaders(t, uuid.MustParse(jordanLee)), wantStatus: http.StatusOK, wantRole: "referee"},
		{name: "a user off the staff reads null", headers: authHeaders(t, searchTestUserID), wantStatus: http.StatusOK},
		{name: "no token reads null", wantStatus: http.StatusOK},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			resp := testkit.New(t).
				Request(testkit.Request{
					App:     app,
					Route:   "/api/v1/tournaments/" + fallOpen2026 + "/role",
					Method:  testkit.GET,
					Headers: tt.headers,
				}).
				AssertStatus(tt.wantStatus)

			if tt.wantStatus == http.StatusOK {
				body := resp.GetBody()
				role, present := body["role"]
				require.True(t, present, "role must be present even when null")
				assert.Equal(t, tt.wantRole, role)
			}
		})
	}
}
