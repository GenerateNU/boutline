package tests

import (
	"net/http"
	"testing"

	"github.com/gofiber/fiber/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"

	"boutline/internal/tests/testkit"
)

// The pool's last bout ending completes the pool, so the stage can end without confirming.
func TestLastPoolBoutCompletesThePool(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)

	tests := []struct {
		name   string
		finish func(t *testing.T, app *fiber.App, db *gorm.DB, boutRoute, boutID string)
	}{
		{"final score entered", func(t *testing.T, app *fiber.App, _ *gorm.DB, boutRoute, _ string) {
			sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/result",
				map[string]any{"competitor_1_score": 5, "competitor_2_score": 3}, http.StatusCreated)
		}},
		{"fenced and ended", func(t *testing.T, app *fiber.App, db *gorm.DB, boutRoute, boutID string) {
			sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/start", nil, http.StatusOK)
			var scorer string
			require.NoError(t, db.Raw("SELECT competitor_1_id FROM bouts WHERE id = ?", boutID).Scan(&scorer).Error)
			for range 5 {
				sendAs(t, app, jordanLee, testkit.POST, "/api/v1/scoring", map[string]any{
					"created_by": jordanLee, "competitor_id": scorer, "bout_id": boutID,
				}, http.StatusCreated)
			}
			sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/end", nil, http.StatusOK)
		}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			created := createDemo(t, app, db, "pools_one_left")
			focus := created["focus"].(map[string]any)
			poolID, boutID := focus["pool_id"].(string), focus["bout_id"].(string)
			boutRoute := "/api/v1/bouts/" + boutID
			var stageID string
			require.NoError(t, db.Raw("SELECT pool_stage_id FROM pools WHERE id = ?", poolID).Scan(&stageID).Error)

			sendAs(t, app, jordanLee, testkit.POST, boutRoute+"/claim", nil, http.StatusOK)
			tt.finish(t, app, db, boutRoute, boutID)

			sheet := send(t, app, testkit.GET, "/api/v1/pool-sheets/"+poolID, nil, http.StatusOK)
			assert.Equal(t, "ended", sheet["status"])
			ended := send(t, app, testkit.POST, "/api/v1/pool-stages/"+stageID+"/end", nil, http.StatusOK)
			assert.Equal(t, "ended", ended["status"])

			de := send(t, app, testkit.POST, "/api/v1/direct-eliminations",
				map[string]any{"event_id": created["event_id"]}, http.StatusCreated)
			drawn := send(t, app, testkit.POST, "/api/v1/direct-eliminations/"+de["id"].(string)+"/generate",
				map[string]any{}, http.StatusOK)
			assert.NotEmpty(t, drawn["entries"])
		})
	}
}
