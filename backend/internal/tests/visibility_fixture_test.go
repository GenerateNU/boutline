package tests

import (
	"math/rand/v2"
	"strconv"
	"strings"
	"testing"

	"boutline/internal/session"

	"github.com/google/uuid"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

const joinCodeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

// visibilityFixture is one tournament with a row in every table the visibility
// rule guards. Marker strings are unique per run so list assertions can look
// for exactly this fixture's rows among whatever else the database holds.
type visibilityFixture struct {
	staffID       uuid.UUID
	tournamentID  uuid.UUID
	eventID       uuid.UUID
	competitorID  uuid.UUID
	boutID        uuid.UUID
	stageID       uuid.UUID
	poolID        uuid.UUID
	deID          uuid.UUID
	scoringID     int64
	code          string
	tournamentTag string
	competitor    string
	club          string
	country       string
}

func randomJoinCode() string {
	code := make([]byte, 8)
	for i := range code {
		code[i] = joinCodeAlphabet[rand.IntN(len(joinCodeAlphabet))]
	}
	return string(code)
}

// unlockCookie unlocks codes oldest first, so the last code is the newest.
func unlockCookie(codes ...string) map[string]string {
	pairs := make([]string, len(codes))
	for i, code := range codes {
		pairs[i] = session.UnlockedCodeCookiePrefix + code + "=" + strconv.Itoa(i+1)
	}
	return map[string]string{"Cookie": strings.Join(pairs, "; ")}
}

func junkUnlockCookies(code string) map[string]string {
	prefix := session.UnlockedCodeCookiePrefix
	return map[string]string{"Cookie": "bad name=x; " + prefix + "zz=1; " + prefix + "OTHER=soon; " +
		prefix + code + "=1"}
}

func withHeaders(maps ...map[string]string) map[string]string {
	merged := map[string]string{}
	for _, m := range maps {
		for k, v := range m {
			merged[k] = v
		}
	}
	return merged
}

func insertVisibilityStaff(t *testing.T, db *gorm.DB) uuid.UUID {
	t.Helper()

	id := uuid.New()
	require.NoError(t, db.Exec(`INSERT INTO users (id, email, password, first_name, last_name, created_at, updated_at)
		VALUES (?, ?, 'unused', 'Visibility', 'Staff', now(), now())`, id, id.String()+"@visibility.test").Error)
	t.Cleanup(func() {
		if err := db.Exec("DELETE FROM users WHERE id = ?", id).Error; err != nil {
			t.Errorf("cleanup user: %v", err)
		}
	})

	return id
}

// insertVisibilityFixture builds a full tournament and removes it on cleanup.
// The staff user is its admin; the fixture's bouts restrict their competitors,
// and direct eliminations and scorings have no foreign key to what they hang
// off, so cleanup deletes those explicitly before the tournament.
func insertVisibilityFixture(t *testing.T, db *gorm.DB, visibility, code string, staffID uuid.UUID, country string) visibilityFixture {
	t.Helper()

	tag := strings.ToUpper(strings.ReplaceAll(uuid.NewString(), "-", ""))[:12]
	f := visibilityFixture{
		staffID:       staffID,
		tournamentID:  uuid.New(),
		eventID:       uuid.New(),
		competitorID:  uuid.New(),
		boutID:        uuid.New(),
		stageID:       uuid.New(),
		poolID:        uuid.New(),
		deID:          uuid.New(),
		code:          code,
		tournamentTag: "Visibility " + tag,
		competitor:    "Vis" + tag,
		club:          "Club " + tag,
		country:       country,
	}
	secondCompetitor := uuid.New()

	exec := func(sql string, values ...any) {
		t.Helper()
		require.NoError(t, db.Exec(sql, values...).Error)
	}

	t.Cleanup(func() {
		for _, cleanup := range []struct{ sql, id string }{
			{"DELETE FROM scorings WHERE bout_id = ?", f.boutID.String()},
			{"DELETE FROM bouts WHERE tournament_id = ?", f.tournamentID.String()},
			{"DELETE FROM direct_eliminations WHERE id = ?", f.deID.String()},
			{"DELETE FROM tournaments WHERE id = ?", f.tournamentID.String()},
		} {
			if err := db.Exec(cleanup.sql, cleanup.id).Error; err != nil {
				t.Errorf("cleanup: %s: %v", cleanup.sql, err)
			}
		}
	})

	exec(`INSERT INTO tournaments (id, name, visibility, code, status, created_by, country, created_at, updated_at)
		VALUES (?, ?, ?, ?, 'active', ?, ?, now(), now())`,
		f.tournamentID, f.tournamentTag, visibility, f.code, staffID, f.country)
	exec(`INSERT INTO tournament_users (user_id, tournament_id, role, created_at, updated_at)
		VALUES (?, ?, 'admin', now(), now())`, staffID, f.tournamentID)
	exec(`INSERT INTO events (id, tournament_id, name, status, created_at, updated_at)
		VALUES (?, ?, 'Visibility Épée', 'active', now(), now())`, f.eventID, f.tournamentID)
	for i, id := range []uuid.UUID{f.competitorID, secondCompetitor} {
		last := f.competitor
		if i == 1 {
			last = "Other" + strings.ToUpper(strings.ReplaceAll(uuid.NewString(), "-", ""))[:12]
		}
		exec(`INSERT INTO competitors (id, event_id, tournament_id, first_name, last_name, gender, birthdate, division, primary_club, created_at, updated_at)
			VALUES (?, ?, ?, 'Fencer', ?, 'O', '2000-01-01', 'Massachusetts', ?, now(), now())`,
			id, f.eventID, f.tournamentID, last, f.club)
	}
	exec(`INSERT INTO pool_stages (id, event_id, max_competitor_per_pool, status, created_at, updated_at)
		VALUES (?, ?, 4, 'active', now(), now())`, f.stageID, f.eventID)
	exec(`INSERT INTO pools (id, pool_stage_id, number, created_at, updated_at)
		VALUES (?, ?, 1, now(), now())`, f.poolID, f.stageID)
	exec(`INSERT INTO bouts (id, tournament_id, points_to_win, status, competitor_1_id, competitor_2_id, pool_id, slot, created_at, updated_at)
		VALUES (?, ?, 5, 'active', ?, ?, ?, 1, now(), now())`,
		f.boutID, f.tournamentID, f.competitorID, secondCompetitor, f.poolID)
	require.NoError(t, db.Raw(`INSERT INTO scorings (created_by, points, competitor_id, bout_id, created_at, updated_at)
		VALUES (?, 1, ?, ?, now(), now()) RETURNING id`, staffID, f.competitorID, f.boutID).Scan(&f.scoringID).Error)
	exec(`INSERT INTO direct_eliminations (id, status, event_id, created_at, updated_at)
		VALUES (?, 'upcoming', ?, now(), now())`, f.deID, f.eventID)

	return f
}
