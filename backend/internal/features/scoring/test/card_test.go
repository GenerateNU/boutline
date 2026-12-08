package test

import (
	"net/http"
	"testing"

	"boutline/internal/features/scoring"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCreateCard(t *testing.T) {
	t.Parallel()

	creator := uuid.NewString()
	fencer1, fencer2 := TestFencer1ID.String(), TestFencer2ID.String()

	tests := []struct {
		name           string
		body           scoring.ScoringCreateBody
		wantCode       int // 0 means created
		wantDetail     string
		wantPoints     int
		wantCompetitor string
	}{
		{
			name:       "a yellow card is worth nothing to the carded fencer",
			body:       scoring.ScoringCreateBody{Kind: scoring.ScoringKindYellow, CardedCompetitorID: fencer1, Points: 1},
			wantPoints: 0, wantCompetitor: fencer1,
		},
		{
			name:       "a red card gives the opponent one touch",
			body:       scoring.ScoringCreateBody{Kind: scoring.ScoringKindRed, CardedCompetitorID: fencer2, Points: 1},
			wantPoints: 1, wantCompetitor: fencer1,
		},
		{
			name:       "a red card is one touch whatever points are sent",
			body:       scoring.ScoringCreateBody{Kind: scoring.ScoringKindRed, CardedCompetitorID: fencer1, Points: 3},
			wantPoints: 1, wantCompetitor: fencer2,
		},
		{
			name:     "refuses a card for someone outside the bout",
			body:     scoring.ScoringCreateBody{Kind: scoring.ScoringKindYellow, CardedCompetitorID: uuid.NewString()},
			wantCode: http.StatusBadRequest, wantDetail: "carded_competitor_id must be one of the bout's competitors",
		},
		{
			name:     "refuses a card with no carded fencer",
			body:     scoring.ScoringCreateBody{Kind: scoring.ScoringKindRed},
			wantCode: http.StatusBadRequest,
		},
		{
			name:     "refuses a card that names who the points go to",
			body:     scoring.ScoringCreateBody{Kind: scoring.ScoringKindRed, CardedCompetitorID: fencer1, CompetitorID: fencer1},
			wantCode: http.StatusBadRequest, wantDetail: "a card takes carded_competitor_id, not competitor_id",
		},
		{
			name:     "refuses a touch that names a carded fencer",
			body:     scoring.ScoringCreateBody{Kind: scoring.ScoringKindTouch, CompetitorID: fencer1, CardedCompetitorID: fencer2, Points: 1},
			wantCode: http.StatusBadRequest, wantDetail: "carded_competitor_id is only for a card",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			body := tt.body
			body.CreatedBy, body.BoutID = creator, TestBoutID.String()
			service := scoring.NewScoringService(NewFakeScoringRepository(), NewTestBouts(), NewTestMemberships())

			out, err := service.CreateScoring(callerCtx(t, TestRefereeID), &scoring.ScoringCreateInput{Body: body})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tt.body.Kind, out.Body.Kind)
			assert.Equal(t, tt.wantPoints, out.Body.Points)
			assert.Equal(t, tt.wantCompetitor, out.Body.CompetitorID)
			assert.Equal(t, &tt.body.CardedCompetitorID, out.Body.CardedCompetitorID)
		})
	}
}

func TestCardsInHistory(t *testing.T) {
	t.Parallel()

	repo := NewFakeScoringRepository()
	service := scoring.NewScoringService(repo, NewTestBouts(), NewTestMemberships())
	ctx := callerCtx(t, TestRefereeID)
	creator := uuid.NewString()
	for _, body := range []scoring.ScoringCreateBody{
		{Kind: scoring.ScoringKindTouch, CompetitorID: TestFencer1ID.String(), Points: 1},
		{Kind: scoring.ScoringKindYellow, CardedCompetitorID: TestFencer2ID.String()},
		{Kind: scoring.ScoringKindRed, CardedCompetitorID: TestFencer2ID.String()},
	} {
		body.CreatedBy, body.BoutID = creator, TestBoutID.String()
		_, err := service.CreateScoring(ctx, &scoring.ScoringCreateInput{Body: body})
		require.NoError(t, err)
	}

	out, err := service.GetScoringHistory(ctx, &scoring.ScoringHistoryInput{BoutID: TestBoutID.String()})

	require.NoError(t, err)
	type row struct {
		kind   scoring.ScoringKind
		scores [2]int
	}
	got := make([]row, 0, len(out.Body.Data))
	for _, entry := range out.Body.Data {
		got = append(got, row{entry.Kind, [2]int{entry.Competitor1Score, entry.Competitor2Score}})
	}
	assert.Equal(t, []row{
		{scoring.ScoringKindRed, [2]int{2, 0}},
		{scoring.ScoringKindYellow, [2]int{1, 0}},
		{scoring.ScoringKindTouch, [2]int{1, 0}},
	}, got)
}

func TestUpdateRefusesACard(t *testing.T) {
	t.Parallel()

	card := seeded(1, TestBoutID)
	card.Kind, card.Points, card.CardedCompetitorID = scoring.ScoringKindYellow, 0, &card.CompetitorID
	service := scoring.NewScoringService(NewFakeScoringRepository(card), NewTestBouts(), NewTestMemberships())

	_, err := service.UpdateScoringByID(callerCtx(t, TestRefereeID), &scoring.ScoringUpdateInput{
		ID: 1, Body: scoring.ScoringUpdateBody{Points: ptr(2)},
	})

	code, detail := apiError(t, err)
	assert.Equal(t, http.StatusConflict, code)
	assert.Equal(t, "a card can't be edited; revoke it and give a new one", detail)
}

func TestYellowAfterACardCountsAsRed(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name           string
		earlier        []scoring.ScoringKind // cards Fencer 1 already has, oldest first
		revokeEarlier  bool
		wantKind       scoring.ScoringKind
		wantPoints     int
		wantCompetitor uuid.UUID
	}{
		{name: "a first yellow is a warning", wantKind: scoring.ScoringKindYellow, wantPoints: 0, wantCompetitor: TestFencer1ID},
		{
			name: "a second yellow gives the opponent a touch", earlier: []scoring.ScoringKind{scoring.ScoringKindYellow},
			wantKind: scoring.ScoringKindYellowRed, wantPoints: 1, wantCompetitor: TestFencer2ID,
		},
		{
			name: "a yellow after a red gives the opponent a touch", earlier: []scoring.ScoringKind{scoring.ScoringKindRed},
			wantKind: scoring.ScoringKindYellowRed, wantPoints: 1, wantCompetitor: TestFencer2ID,
		},
		{
			name: "an undone yellow doesn't count", earlier: []scoring.ScoringKind{scoring.ScoringKindYellow}, revokeEarlier: true,
			wantKind: scoring.ScoringKindYellow, wantPoints: 0, wantCompetitor: TestFencer1ID,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			service := scoring.NewScoringService(NewFakeScoringRepository(), NewTestBouts(), NewTestMemberships())
			ctx := callerCtx(t, TestRefereeID)
			give := func(kind scoring.ScoringKind) *scoring.ScoringOutput {
				out, err := service.CreateScoring(ctx, &scoring.ScoringCreateInput{Body: scoring.ScoringCreateBody{
					CreatedBy: uuid.NewString(), BoutID: TestBoutID.String(), Kind: kind,
					CardedCompetitorID: TestFencer1ID.String(), Points: 1,
				}})
				require.NoError(t, err)
				return out
			}
			for _, kind := range tt.earlier {
				earlier := give(kind)
				if tt.revokeEarlier {
					_, err := service.RevokeScoring(ctx, &scoring.ScoringRevokeInput{
						ID: earlier.Body.ID, Body: scoring.ScoringRevokeBody{RevokedBy: TestRefereeID.String()},
					})
					require.NoError(t, err)
				}
			}

			out := give(scoring.ScoringKindYellow)

			assert.Equal(t, tt.wantKind, out.Body.Kind)
			assert.Equal(t, tt.wantPoints, out.Body.Points)
			assert.Equal(t, tt.wantCompetitor.String(), out.Body.CompetitorID)
		})
	}
}
