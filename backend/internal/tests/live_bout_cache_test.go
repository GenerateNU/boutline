package tests

import (
	"context"
	"fmt"
	"net/http"
	"testing"

	"boutline/internal/features/boutcache"
	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

type liveCacheFixture struct {
	eventID, stageID     uuid.UUID
	activePoolID         uuid.UUID
	upcomingPoolID       uuid.UUID
	poolBoutA, poolBoutB uuid.UUID // active, A is c1 v c2 and B is c1 v c3
	poolFencer           uuid.UUID // c1
	deID                 uuid.UUID
	deBout               uuid.UUID // active, slot 1: seed 1 on top
	deTopFencer          uuid.UUID
}

// Alex runs and referees a pool stage (an active and an upcoming pool) and a drawn tableau in one event.
func insertLiveCacheFixture(t *testing.T, db *gorm.DB) liveCacheFixture {
	t.Helper()

	tournamentID := uuid.New()
	f := liveCacheFixture{
		eventID: uuid.New(), stageID: uuid.New(), activePoolID: uuid.New(), upcomingPoolID: uuid.New(),
		poolBoutA: uuid.New(), poolBoutB: uuid.New(), deID: uuid.New(), deBout: uuid.New(),
	}

	t.Cleanup(func() {
		for _, sql := range []string{
			"DELETE FROM scorings WHERE bout_id IN (SELECT id FROM bouts WHERE tournament_id = ?)",
			"DELETE FROM bouts WHERE tournament_id = ?",
			"DELETE FROM direct_elimination_entries WHERE direct_elimination_id IN (SELECT id FROM direct_eliminations WHERE event_id IN (SELECT id FROM events WHERE tournament_id = ?))",
			"DELETE FROM direct_eliminations WHERE event_id IN (SELECT id FROM events WHERE tournament_id = ?)",
			"DELETE FROM pools WHERE pool_stage_id IN (SELECT id FROM pool_stages WHERE event_id IN (SELECT id FROM events WHERE tournament_id = ?))",
			"DELETE FROM pool_stages WHERE event_id IN (SELECT id FROM events WHERE tournament_id = ?)",
			"DELETE FROM tournaments WHERE id = ?",
		} {
			if err := db.Exec(sql, tournamentID).Error; err != nil {
				t.Errorf("cleanup: %s: %v", sql, err)
			}
		}
	})

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}
	fencer := func(name string) uuid.UUID {
		id := uuid.New()
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', now(), now())`,
			id, f.eventID, tournamentID, name)

		return id
	}

	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, created_at, updated_at)
		VALUES (?, 'Live Cache Fixture', 'private', ?, 'active', ?, now(), now())`,
		tournamentID, tournamentID.String()[:8], alexMorgan)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, alexMorgan, tournamentID)
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Live Cache Épée', 'active', now(), now())`, f.eventID, tournamentID)
	exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, started_at, created_at, updated_at)
		VALUES (?, ?, 4, 'active', now(), now(), now())`, f.stageID, f.eventID)
	exec(`INSERT INTO pools (id, pool_stage_id, referee_id, number, started_at, created_at, updated_at)
		VALUES (?, ?, ?, 1, now(), now(), now())`, f.activePoolID, f.stageID, alexMorgan)
	exec(`INSERT INTO pools (id, pool_stage_id, referee_id, number, created_at, updated_at)
		VALUES (?, ?, ?, 2, now(), now())`, f.upcomingPoolID, f.stageID, alexMorgan)

	poolBout := func(id, poolID uuid.UUID, slot int, status string, c1, c2 uuid.UUID) {
		exec(`INSERT INTO bouts (id, tournament_id, referee_id, points_to_win, time_limit_seconds, status,
				competitor_1_id, competitor_2_id, pool_id, slot, created_at, updated_at)
			VALUES (?, ?, ?, 5, 180, ?, ?, ?, ?, ?, now(), now())`,
			id, tournamentID, alexMorgan, status, c1, c2, poolID, slot)
	}
	f.poolFencer = fencer("Live One")
	second, third := fencer("Live Two"), fencer("Live Three")
	poolBout(f.poolBoutA, f.activePoolID, 1, "active", f.poolFencer, second)
	poolBout(f.poolBoutB, f.activePoolID, 2, "active", f.poolFencer, third)
	poolBout(uuid.New(), f.upcomingPoolID, 1, "upcoming", fencer("Live Four"), fencer("Live Five"))

	exec(`INSERT INTO direct_eliminations (id, status, event_id, created_at, updated_at)
		VALUES (?, 'active', ?, now(), now())`, f.deID, f.eventID)
	seeds := make([]uuid.UUID, 4)
	for i := range seeds {
		seeds[i] = fencer(fmt.Sprintf("Live Seed %d", i+1))
		exec(`INSERT INTO direct_elimination_entries (direct_elimination_id, competitor_id, seed, created_at, updated_at)
			VALUES (?, ?, ?, now(), now())`, f.deID, seeds[i], i+1)
	}
	f.deTopFencer = seeds[0]
	for slot, pairing := range [][2]int{{0, 3}, {1, 2}} {
		id := uuid.New()
		if slot == 0 {
			id = f.deBout
		}
		exec(`INSERT INTO bouts (id, tournament_id, referee_id, points_to_win, time_limit_seconds, status,
				competitor_1_id, competitor_2_id, direct_elimination_id, round_size, slot, created_at, updated_at)
			VALUES (?, ?, ?, 5, 120, 'active', ?, ?, ?, 4, ?, now(), now())`,
			id, tournamentID, alexMorgan, seeds[pairing[0]], seeds[pairing[1]], f.deID, slot+1)
	}

	return f
}

func postTouch(t *testing.T, app *fiber.App, headers map[string]string, boutID, competitorID uuid.UUID) {
	t.Helper()

	testkit.New(t).
		Request(testkit.Request{
			App:    app,
			Route:  "/api/v1/scoring",
			Method: testkit.POST,
			Body: map[string]any{
				"created_by":    alexMorgan,
				"points":        1,
				"competitor_id": competitorID.String(),
				"bout_id":       boutID.String(),
			},
			Headers: headers,
		}).
		AssertStatus(http.StatusCreated)
}

func insertLiveCacheTouch(t *testing.T, db *gorm.DB, boutID, competitorID uuid.UUID) {
	t.Helper()

	insertTouches(t, db, boutID, competitorID, 1)
}

func poolSheetOf(t *testing.T, sheet any) map[string]any {
	t.Helper()

	asMap, ok := sheet.(map[string]any)
	require.True(t, ok, "sheet is %T", sheet)

	return asMap
}

func firstBoutScore(t *testing.T, sheet any) string {
	t.Helper()

	bouts := asObjects(t, poolSheetOf(t, sheet)["bouts"], "bouts")
	require.NotEmpty(t, bouts)

	return fmt.Sprint(bouts[0]["competitor_1_score"])
}

func sheetStatusAndStrip(t *testing.T, sheet any) string {
	t.Helper()

	asMap := poolSheetOf(t, sheet)
	strip, _ := asMap["strip"].(string)

	return fmt.Sprintf("%v/%s", asMap["status"], strip)
}

// The pool, tableau and stage-result reads are served from Redis, so a database write the API never saw
// stays invisible until an API write drops the key. Also runs boutcache's lookups against real Postgres.
func TestLiveBoutCachesAgainstRealRedis(t *testing.T) {
	app, redisClient, db := testkit.GetDBAndCacheTestApp(t)
	headers := authHeaders(t, uuid.MustParse(alexMorgan))

	sheetKey := func(ids ...uuid.UUID) []string {
		keys := make([]string, 0, len(ids))
		for _, id := range ids {
			keys = append(keys, boutcache.PoolSheetKey(id))
		}

		return keys
	}

	tests := []struct {
		name    string
		route   func(f liveCacheFixture) string
		query   func(f liveCacheFixture) map[string]string
		filled  func(f liveCacheFixture) []string
		dropped func(f liveCacheFixture) []string
		// observe reads what the response shows of the written value.
		observe func(t *testing.T, f liveCacheFixture, body map[string]any) string
		bypass  func(t *testing.T, f liveCacheFixture)
		write   func(t *testing.T, f liveCacheFixture)
		want    [3]string // before the bypass, after it, after the API write
	}{
		{
			name:    "pool sheet by id, touch",
			route:   func(f liveCacheFixture) string { return "/api/v1/pool-sheets/" + f.activePoolID.String() },
			filled:  func(f liveCacheFixture) []string { return sheetKey(f.activePoolID) },
			dropped: func(f liveCacheFixture) []string { return sheetKey(f.activePoolID) },
			observe: func(t *testing.T, _ liveCacheFixture, body map[string]any) string { return firstBoutScore(t, body) },
			bypass:  func(t *testing.T, f liveCacheFixture) { insertLiveCacheTouch(t, db, f.poolBoutA, f.poolFencer) },
			write:   func(t *testing.T, f liveCacheFixture) { postTouch(t, app, headers, f.poolBoutA, f.poolFencer) },
			want:    [3]string{"0", "0", "2"},
		},
		{
			name:  "pool sheets by event, touch",
			route: func(liveCacheFixture) string { return "/api/v1/pool-sheets" },
			query: func(f liveCacheFixture) map[string]string {
				return map[string]string{"event_id": f.eventID.String()}
			},
			filled: func(f liveCacheFixture) []string { return sheetKey(f.activePoolID, f.upcomingPoolID) },
			// The upcoming pool's sheet has nothing to do with the bout.
			dropped: func(f liveCacheFixture) []string { return sheetKey(f.activePoolID) },
			observe: func(t *testing.T, _ liveCacheFixture, body map[string]any) string {
				return firstBoutScore(t, asObjects(t, body["data"], "data")[0])
			},
			bypass: func(t *testing.T, f liveCacheFixture) { insertLiveCacheTouch(t, db, f.poolBoutA, f.poolFencer) },
			write:  func(t *testing.T, f liveCacheFixture) { postTouch(t, app, headers, f.poolBoutA, f.poolFencer) },
			want:   [3]string{"0", "0", "2"},
		},
		{
			name:  "pool sheets by ids, touch",
			route: func(liveCacheFixture) string { return "/api/v1/pool-sheets" },
			query: func(f liveCacheFixture) map[string]string {
				return map[string]string{"ids": f.activePoolID.String()}
			},
			filled:  func(f liveCacheFixture) []string { return sheetKey(f.activePoolID) },
			dropped: func(f liveCacheFixture) []string { return sheetKey(f.activePoolID) },
			observe: func(t *testing.T, _ liveCacheFixture, body map[string]any) string {
				return firstBoutScore(t, asObjects(t, body["data"], "data")[0])
			},
			bypass: func(t *testing.T, f liveCacheFixture) { insertLiveCacheTouch(t, db, f.poolBoutA, f.poolFencer) },
			write:  func(t *testing.T, f liveCacheFixture) { postTouch(t, app, headers, f.poolBoutA, f.poolFencer) },
			want:   [3]string{"0", "0", "2"},
		},
		{
			name:    "pool sheet by id, start pool",
			route:   func(f liveCacheFixture) string { return "/api/v1/pool-sheets/" + f.upcomingPoolID.String() },
			filled:  func(f liveCacheFixture) []string { return sheetKey(f.upcomingPoolID) },
			dropped: func(f liveCacheFixture) []string { return sheetKey(f.upcomingPoolID) },
			observe: func(t *testing.T, _ liveCacheFixture, body map[string]any) string {
				return sheetStatusAndStrip(t, body)
			},
			bypass: func(t *testing.T, f liveCacheFixture) {
				require.NoError(t, db.Exec(`UPDATE pools SET strip = 'Strip 9' WHERE id = ?`, f.upcomingPoolID).Error)
			},
			write: func(t *testing.T, f liveCacheFixture) {
				testkit.New(t).
					Request(testkit.Request{
						App: app, Route: "/api/v1/pools/" + f.upcomingPoolID.String() + "/start", Method: testkit.POST, Headers: headers,
					}).
					AssertStatus(http.StatusOK)
			},
			want: [3]string{"upcoming/", "upcoming/", "active/Strip 9"},
		},
		{
			name:    "tableau, touch on a direct elimination bout",
			route:   func(f liveCacheFixture) string { return "/api/v1/events/" + f.eventID.String() + "/tableau" },
			filled:  func(f liveCacheFixture) []string { return []string{boutcache.TableauKey(f.deID)} },
			dropped: func(f liveCacheFixture) []string { return []string{boutcache.TableauKey(f.deID)} },
			observe: func(t *testing.T, _ liveCacheFixture, body map[string]any) string {
				return fmt.Sprint(tableauBouts(t, tableauRounds(t, body)[0])[0]["top_score"])
			},
			bypass: func(t *testing.T, f liveCacheFixture) { insertLiveCacheTouch(t, db, f.deBout, f.deTopFencer) },
			write:  func(t *testing.T, f liveCacheFixture) { postTouch(t, app, headers, f.deBout, f.deTopFencer) },
			want:   [3]string{"0", "0", "2"},
		},
		{
			name:    "pool stage results, ending a pool bout",
			route:   func(f liveCacheFixture) string { return "/api/v1/events/" + f.eventID.String() + "/pool-stage-results" },
			filled:  func(f liveCacheFixture) []string { return []string{boutcache.PoolStageBoutsKey(f.stageID)} },
			dropped: func(f liveCacheFixture) []string { return []string{boutcache.PoolStageBoutsKey(f.stageID)} },
			observe: func(t *testing.T, f liveCacheFixture, body map[string]any) string {
				for _, row := range asObjects(t, body["data"], "data") {
					if row["competitor_id"] == f.poolFencer.String() {
						return fmt.Sprint(row["matches"])
					}
				}
				t.Fatalf("fencer %s is not in the results", f.poolFencer)

				return ""
			},
			bypass: func(t *testing.T, f liveCacheFixture) {
				require.NoError(t, db.Exec(`UPDATE bouts SET status = 'ended', completed_at = now() WHERE id = ?`, f.poolBoutA).Error)
			},
			write: func(t *testing.T, f liveCacheFixture) {
				postBout(t, app, headers, f.poolBoutB, "end", nil).AssertStatus(http.StatusOK)
			},
			want: [3]string{"0", "0", "2"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			f := insertLiveCacheFixture(t, db)
			ctx := t.Context()
			// t.Context is cancelled before cleanups run.
			cleanupCtx := context.WithoutCancel(ctx)
			keys := append(tt.filled(f), tt.dropped(f)...)
			deleteKeys(t, ctx, redisClient, keys)
			t.Cleanup(func() { deleteKeys(t, cleanupCtx, redisClient, keys) })

			query := map[string]string{}
			if tt.query != nil {
				query = tt.query(f)
			}
			read := func() map[string]any {
				return testkit.New(t).
					Request(testkit.Request{App: app, Route: tt.route(f), Method: testkit.GET, Query: query, Headers: headers}).
					AssertStatus(http.StatusOK).
					GetBody()
			}
			assertKeys := func(keys []string, want int64, msg string) {
				t.Helper()
				exists, err := redisClient.Exists(ctx, keys...).Result()
				require.NoError(t, err)
				assert.Equal(t, want, exists, msg)
			}

			assert.Equal(t, tt.want[0], tt.observe(t, f, read()))
			assertKeys(tt.filled(f), int64(len(tt.filled(f))), "the GET should have filled its keys")

			tt.bypass(t, f)
			assert.Equal(t, tt.want[1], tt.observe(t, f, read()), "a database write the API never saw must stay cached")

			tt.write(t, f)
			assertKeys(tt.dropped(f), 0, "the API write should have dropped the keys")
			assert.Equal(t, tt.want[2], tt.observe(t, f, read()))
		})
	}
}

func deleteKeys(t *testing.T, ctx context.Context, client *redis.Client, keys []string) {
	t.Helper()

	for _, key := range keys {
		if err := client.Del(ctx, key, key+":gen").Err(); err != nil {
			t.Errorf("delete cache key %s: %v", key, err)
		}
	}
}
