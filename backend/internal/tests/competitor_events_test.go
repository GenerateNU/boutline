package tests

import (
	"net/http"
	"testing"

	"boutline/internal/tests/testkit"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

// Matching a fencer's entries is real SQL (name, birthdate and gender across the
// tournament's competitor rows), so only a real database can check it.

// Junior Women's Foil shares the Fall Open with Senior Mixed Épée in seeds/seed.sql.
const womensFoilEventID = "c0000000-0000-4000-8000-000000000002"

func createNamedCompetitor(t *testing.T, app *fiber.App, eventID, firstName, lastName, birthdate string) string {
	t.Helper()

	admin := eventAdmin(eventID)
	id := createdID(t, sendAs(t, app, admin, testkit.POST, "/api/v1/competitors", map[string]any{
		"eventId": eventID, "firstName": firstName, "lastName": lastName,
		"gender": "F", "birthdate": birthdate, "division": "Massachusetts",
	}, http.StatusCreated))
	t.Cleanup(func() { sendAs(t, app, admin, testkit.DELETE, "/api/v1/competitors/"+id, nil, http.StatusNoContent) })

	return id
}

func TestCompetitorEventsAgainstRealDatabase(t *testing.T) {
	app := testkit.GetDBTestApp(t)

	epeeEntry := createNamedCompetitor(t, app, mixedEpeeEventID, "Ottoline", "Quillfeather", "1999-05-17")
	// The same fencer in another event, typed in another case.
	createNamedCompetitor(t, app, womensFoilEventID, "ottoline", "QUILLFEATHER", "1999-05-17")
	// Same name but a different birthdate, so a different fencer.
	namesake := createNamedCompetitor(t, app, mixedEpeeEventID, "Ottoline", "Quillfeather", "2001-02-03")
	// Same fencer in another tournament.
	createNamedCompetitor(t, app, openEpeeEventID, "Ottoline", "Quillfeather", "1999-05-17")

	tests := []struct {
		name       string
		id         string
		wantStatus int
		wantEvents []string
	}{
		{
			name:       "lists only this fencer's events in this tournament",
			id:         epeeEntry,
			wantStatus: http.StatusOK,
			wantEvents: []string{mixedEpeeEventID, womensFoilEventID},
		},
		{
			name:       "tells apart a namesake with another birthdate",
			id:         namesake,
			wantStatus: http.StatusOK,
			wantEvents: []string{mixedEpeeEventID},
		},
		{name: "reports an unknown competitor as not found", id: uuid.NewString(), wantStatus: http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			body := send(t, app, testkit.GET, "/api/v1/competitors/"+tt.id+"/events", nil, tt.wantStatus)
			if tt.wantEvents == nil {
				return
			}

			events := []string{}
			for _, listed := range body["data"].([]any) {
				events = append(events, listed.(map[string]any)["id"].(string))
			}
			assert.ElementsMatch(t, tt.wantEvents, events)
		})
	}
}
