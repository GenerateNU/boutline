package test

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"

	"boutline/internal/features/bout"
	"boutline/internal/features/event"
	"boutline/internal/features/tableau"

	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// listFixture holds a drawn event, an undrawn one, and a drawn one the caller cannot see.
type listFixture struct {
	drawn, undrawn, hidden uuid.UUID
	service                tableau.TableauService
	single                 map[uuid.UUID]tableau.TableauBody
}

func newListFixture(t *testing.T) listFixture {
	t.Helper()

	drawn := newFixture(4, boutRow(4, 1, bout.BoutStatusUpcoming), boutRow(4, 2, bout.BoutStatusActive))
	hidden := newFixture(2, boutRow(2, 1, bout.BoutStatusUpcoming))
	undrawnID := uuid.New()

	repo := &FakeTableauRepository{Tableaus: map[uuid.UUID]tableau.TableauRow{}, Bouts: map[uuid.UUID][]tableau.BoutRow{}}
	for _, fx := range []fixture{drawn, hidden} {
		repo.Tableaus[fx.eventID] = fx.repo.Tableaus[fx.eventID]
		for id, bouts := range fx.repo.Bouts {
			repo.Bouts[id] = bouts
		}
	}
	events := &FakeEventLookup{Events: map[uuid.UUID]event.Event{
		drawn.eventID: {ID: drawn.eventID, TournamentID: tournamentID},
		undrawnID:     {ID: undrawnID, TournamentID: tournamentID},
	}}
	service := tableau.NewTableauService(repo, events, tableau.NewTableauLoader(repo))

	single := map[uuid.UUID]tableau.TableauBody{}
	for _, id := range []uuid.UUID{drawn.eventID, undrawnID} {
		out, err := service.GetTableau(t.Context(), &tableau.TableauInput{ID: id.String()})
		require.NoError(t, err)
		single[id] = out.Body
	}

	return listFixture{drawn: drawn.eventID, undrawn: undrawnID, hidden: hidden.eventID, service: service, single: single}
}

func newListAPI(t *testing.T, fx listFixture) humatest.TestAPI {
	t.Helper()

	_, api := humatest.New(t)
	tableau.RegisterTableauService(api, fx.service)

	return api
}

func joinIDs(ids ...uuid.UUID) string {
	parts := make([]string, len(ids))
	for i, id := range ids {
		parts[i] = id.String()
	}

	return strings.Join(parts, ",")
}

func TestListTableaus(t *testing.T) {
	t.Parallel()

	fx := newListFixture(t)
	missing := uuid.New()

	tests := []struct {
		name string
		ids  []uuid.UUID
		want []uuid.UUID
	}{
		{name: "follows request order", ids: []uuid.UUID{fx.undrawn, fx.drawn}, want: []uuid.UUID{fx.undrawn, fx.drawn}},
		{name: "omits events that do not exist", ids: []uuid.UUID{missing, fx.drawn}, want: []uuid.UUID{fx.drawn}},
		{name: "omits events the caller cannot see", ids: []uuid.UUID{fx.hidden, fx.drawn}, want: []uuid.UUID{fx.drawn}},
		{name: "answers a repeated id once", ids: []uuid.UUID{fx.drawn, fx.drawn}, want: []uuid.UUID{fx.drawn}},
		{name: "all unknown is an empty list", ids: []uuid.UUID{missing, fx.hidden}, want: []uuid.UUID{}},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := fx.service.ListTableaus(t.Context(), &tableau.TableauListInput{EventIDs: joinIDs(tt.ids...)})
			require.NoError(t, err)

			got := make([]uuid.UUID, len(out.Body.Data))
			for i, entry := range out.Body.Data {
				got[i] = uuid.MustParse(entry.EventID)
			}
			assert.Equal(t, tt.want, got)
		})
	}

	t.Run("each entry matches the single-event tableau", func(t *testing.T) {
		t.Parallel()

		out, err := fx.service.ListTableaus(t.Context(), &tableau.TableauListInput{EventIDs: joinIDs(fx.drawn, fx.undrawn)})
		require.NoError(t, err)

		require.Len(t, out.Body.Data, 2)
		for _, entry := range out.Body.Data {
			assert.Equal(t, fx.single[uuid.MustParse(entry.EventID)], entry.TableauBody)
		}
		assert.Empty(t, out.Body.Data[1].Rounds)
		assert.NotNil(t, out.Body.Data[1].Rounds)
	})
}

func TestListTableausInput(t *testing.T) {
	t.Parallel()

	fx := newListFixture(t)
	tooMany := make([]uuid.UUID, tableau.TableauMaxEventIDs+1)
	for i := range tooMany {
		tooMany[i] = uuid.New()
	}
	atLimit := tooMany[:tableau.TableauMaxEventIDs]

	tests := []struct {
		name       string
		ids        string
		wantStatus int
	}{
		{name: "missing ids is rejected", ids: "", wantStatus: http.StatusBadRequest},
		{name: "only separators is rejected", ids: ",,", wantStatus: http.StatusBadRequest},
		{name: "a bad id is rejected", ids: fx.drawn.String() + ",nope", wantStatus: http.StatusBadRequest},
		{name: "past the limit is rejected", ids: joinIDs(tooMany...), wantStatus: http.StatusBadRequest},
		{name: "exactly the limit is accepted", ids: joinIDs(atLimit...), wantStatus: http.StatusOK},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			resp := newListAPI(t, fx).Get("/api/v1/tableaus?event_ids=" + tt.ids)

			assert.Equal(t, tt.wantStatus, resp.Code, "body: %s", resp.Body)
		})
	}
}

func TestListTableausWireFormat(t *testing.T) {
	t.Parallel()

	fx := newListFixture(t)

	resp := newListAPI(t, fx).Get("/api/v1/tableaus?event_ids=" + joinIDs(fx.drawn))

	require.Equal(t, http.StatusOK, resp.Code, "body: %s", resp.Body)
	var body struct {
		Data []map[string]any `json:"data"`
	}
	require.NoError(t, json.Unmarshal(resp.Body.Bytes(), &body))
	require.Len(t, body.Data, 1)
	assert.Equal(t, fx.drawn.String(), body.Data[0]["event_id"])
	assert.Len(t, body.Data[0]["rounds"], 2)
}
