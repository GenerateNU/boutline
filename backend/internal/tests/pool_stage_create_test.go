package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

const poolStageCreateRoute = "/api/v1/pool-stages"

// poolStageCreateEvent inserts a tournament Alex runs with one event and no pool stage.
func poolStageCreateEvent(t *testing.T, db *gorm.DB) uuid.UUID {
	t.Helper()

	tournamentID, eventID := uuid.New(), uuid.New()

	t.Cleanup(func() {
		if err := db.Exec("DELETE FROM tournaments WHERE id = ?", tournamentID).Error; err != nil {
			t.Errorf("cleanup: delete tournament: %v", err)
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Pool Stage Create Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Pool Stage Create Fixture Épée', 'active', now(), now())`, eventID, tournamentID)

	return eventID
}

func poolStageCreateBody(eventID uuid.UUID) map[string]any {
	return map[string]any{"event_id": eventID.String(), "max_competitor_per_pool": 10}
}

// poolStageCreatePost is safe to call from goroutines: it reports failures by return value.
func poolStageCreatePost(app *fiber.App, headers map[string]string, eventID uuid.UUID) (int, string, error) {
	encoded, err := json.Marshal(poolStageCreateBody(eventID))
	if err != nil {
		return 0, "", err
	}

	req := httptest.NewRequest(http.MethodPost, poolStageCreateRoute, bytes.NewReader(encoded))
	req.Header.Set(fiber.HeaderContentType, fiber.MIMEApplicationJSON)
	for key, value := range headers {
		req.Header.Set(key, value)
	}

	resp, err := app.Test(req)
	if err != nil {
		return 0, "", err
	}
	defer func() { _ = resp.Body.Close() }()

	var body struct {
		ID string `json:"id"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		return resp.StatusCode, "", err
	}

	return resp.StatusCode, body.ID, nil
}

func poolStageCreateCount(t *testing.T, db *gorm.DB, eventID uuid.UUID) int64 {
	t.Helper()

	var count int64
	require.NoError(t, db.Raw("SELECT count(*) FROM pool_stages WHERE event_id = ?", eventID).Scan(&count).Error)

	return count
}

func TestCreatePoolStageIsIdempotentAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	eventID := poolStageCreateEvent(t, db)

	first := send(t, app, testkit.POST, poolStageCreateRoute, poolStageCreateBody(eventID), http.StatusCreated)
	second := send(t, app, testkit.POST, poolStageCreateRoute, poolStageCreateBody(eventID), http.StatusOK)

	assert.NotEmpty(t, first["id"])
	assert.Equal(t, first["id"], second["id"])
	assert.EqualValues(t, 1, poolStageCreateCount(t, db, eventID))
}

func TestCreatePoolStageConcurrentAgainstRealDatabase(t *testing.T) {
	app, _, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))
	eventID := poolStageCreateEvent(t, db)

	const callers = 5
	type outcome struct {
		status int
		id     string
		err    error
	}
	outcomes := make([]outcome, callers)

	start := make(chan struct{})
	var wg sync.WaitGroup
	for i := range callers {
		wg.Go(func() {
			<-start
			status, id, err := poolStageCreatePost(app, headers, eventID)
			outcomes[i] = outcome{status, id, err}
		})
	}
	close(start)
	wg.Wait()

	created := 0
	for _, got := range outcomes {
		require.NoError(t, got.err)
		assert.Equal(t, outcomes[0].id, got.id)
		if got.status == http.StatusCreated {
			created++
		} else {
			assert.Equal(t, http.StatusOK, got.status)
		}
	}
	assert.Equal(t, 1, created)
	assert.NotEmpty(t, outcomes[0].id)
	assert.EqualValues(t, 1, poolStageCreateCount(t, db, eventID))
}
