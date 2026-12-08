package scoring

import (
	"time"

	"boutline/internal/utils"
)

// historyKindOvertime only appears in the scoring history and is never stored.
const historyKindOvertime ScoringKind = "overtime"

type ScoringResponse struct {
	ID                 int64       `json:"id"`
	CreatedBy          string      `json:"created_by" format:"uuid"`
	Kind               ScoringKind `json:"kind" enum:"touch,yellow,red,yellow_red,double"`
	Points             int         `json:"points" doc:"Points granted for this score"`
	CompetitorID       string      `json:"competitor_id" format:"uuid" doc:"Competitor the points go to"`
	CardedCompetitorID *string     `json:"carded_competitor_id" format:"uuid" doc:"Competitor who got the card; null for a touch"`
	BoutID             string      `json:"bout_id" format:"uuid"`
	PairID             *string     `json:"pair_id" format:"uuid" doc:"Shared by the two rows of a double touch; null otherwise"`
	RevokedAt          *time.Time  `json:"revoked_at" doc:"Set when a referee revokes the score (soft delete), otherwise null"`
	RevokedBy          *string     `json:"revoked_by" format:"uuid" doc:"Referee who revoked the score, otherwise null"`
	CreatedAt          time.Time   `json:"created_at"`
	UpdatedAt          time.Time   `json:"updated_at"`
}

func newScoringResponse(scoring Scoring) ScoringResponse {
	var revokedBy *string
	if scoring.RevokedBy != nil {
		s := scoring.RevokedBy.String()
		revokedBy = &s
	}

	return ScoringResponse{
		ID:                 scoring.ID,
		CreatedBy:          scoring.CreatedBy.String(),
		Kind:               scoring.Kind,
		Points:             scoring.Points,
		CompetitorID:       scoring.CompetitorID.String(),
		CardedCompetitorID: utils.OptionalUUIDString(scoring.CardedCompetitorID),
		BoutID:             scoring.BoutID.String(),
		PairID:             utils.OptionalUUIDString(scoring.PairID),
		RevokedAt:          scoring.RevokedAt,
		RevokedBy:          revokedBy,
		CreatedAt:          scoring.CreatedAt,
		UpdatedAt:          scoring.UpdatedAt,
	}
}

type ScoringCreateBody struct {
	CreatedBy          string      `json:"created_by" format:"uuid" doc:"User recording the score"`
	Kind               ScoringKind `json:"kind,omitempty" enum:"touch,yellow,red" default:"touch" doc:"A touch, or a yellow or red card. A yellow for a fencer who already has a card is stored as yellow_red, a red"`
	Points             int         `json:"points,omitempty" default:"1" minimum:"1" doc:"Points granted for a touch, defaults to 1; ignored for a card"`
	CompetitorID       string      `json:"competitor_id,omitempty" format:"uuid" doc:"Competitor who scored; a touch only"`
	CardedCompetitorID string      `json:"carded_competitor_id,omitempty" format:"uuid" doc:"Competitor who got the card; a card only"`
	BoutID             string      `json:"bout_id" format:"uuid" doc:"Match the score belongs to"`
}

type ScoringCreateInput struct {
	Body ScoringCreateBody
}

type ScoringIDInput struct {
	ID int64 `path:"id" minimum:"1" doc:"Scoring ID"`
}

type ScoringRevokeInput struct {
	ID   int64 `path:"id" minimum:"1" doc:"Scoring ID"`
	Body ScoringRevokeBody
}

type ScoringRevokeBody struct {
	RevokedBy string `json:"revoked_by" format:"uuid" doc:"Referee revoking the score"`
}

type ScoringUpdateBody struct {
	Points       *int    `json:"points,omitempty" minimum:"1" doc:"New points value"`
	CompetitorID *string `json:"competitor_id,omitempty" format:"uuid" doc:"New competitor ID"`
}

type ScoringUpdateInput struct {
	ID   int64 `path:"id" minimum:"1" doc:"Scoring ID"`
	Body ScoringUpdateBody
}

type ScoringListInput struct {
	BoutID         string `path:"bout_id" format:"uuid" doc:"Match ID"`
	IncludeRevoked bool   `query:"include_revoked" default:"false" doc:"Include revoked scores, for replay"`
	Limit          int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset         int    `query:"offset" default:"0" minimum:"0"`
}

type ScoringOutput struct {
	Body ScoringResponse
}

type ScoringListBody struct {
	Data   []ScoringResponse `json:"data"`
	Total  int64             `json:"total" doc:"Scores for the match, ignoring the page"`
	Limit  int               `json:"limit"`
	Offset int               `json:"offset"`
}

type ScoringListOutput struct {
	Body ScoringListBody
}

// createdScoringsBody lists the rows one request created, as a single full page.
func createdScoringsBody(rows []Scoring) ScoringListBody {
	data := make([]ScoringResponse, 0, len(rows))
	for _, row := range rows {
		data = append(data, newScoringResponse(row))
	}

	return ScoringListBody{Data: data, Total: int64(len(data)), Limit: len(data)}
}

type ScoringHistoryInput struct {
	BoutID string `path:"bout_id" format:"uuid" doc:"Match ID"`
}

type ScoringHistoryEntry struct {
	ID                 int64       `json:"id"`
	Kind               ScoringKind `json:"kind" enum:"touch,yellow,red,yellow_red,double,overtime" doc:"overtime marks when overtime started; its competitor_id is the fencer given priority"`
	CompetitorID       string      `json:"competitor_id" format:"uuid" doc:"Competitor the points go to"`
	CardedCompetitorID *string     `json:"carded_competitor_id" format:"uuid" doc:"Competitor who got the card; null for a touch"`
	Points             int         `json:"points"`
	CreatedAt          time.Time   `json:"created_at"`
	RevokedAt          *time.Time  `json:"revoked_at" doc:"Set when the score was undone; later scores no longer count it"`
	Competitor1Score   int         `json:"competitor_1_score" doc:"Competitor 1's total once this score is added to the live scores before it"`
	Competitor2Score   int         `json:"competitor_2_score" doc:"Competitor 2's total once this score is added to the live scores before it"`
}

type ScoringHistoryBody struct {
	Data []ScoringHistoryEntry `json:"data"`
}

type ScoringHistoryOutput struct {
	Body ScoringHistoryBody
}

type BoutResultBody struct {
	Competitor1Score int `json:"competitor_1_score" minimum:"0" doc:"Competitor 1's final score"`
	Competitor2Score int `json:"competitor_2_score" minimum:"0" doc:"Competitor 2's final score"`
}

type BoutResultInput struct {
	ID   string `path:"id" format:"uuid" doc:"Bout ID"`
	Body BoutResultBody
}

type DoubleTouchBody struct {
	CreatedBy string `json:"created_by" format:"uuid" doc:"User recording the double touch"`
	BoutID    string `json:"bout_id" format:"uuid" doc:"Épée bout the double touch belongs to"`
}

type DoubleTouchInput struct {
	Body DoubleTouchBody
}
