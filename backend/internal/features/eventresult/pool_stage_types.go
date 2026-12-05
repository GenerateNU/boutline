package eventresult

import "boutline/internal/features/pool"

type PoolStageResultListInput struct {
	ID     string `path:"id" format:"uuid" doc:"Event ID"`
	Limit  int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset int    `query:"offset" default:"0" minimum:"0"`
	Query  string `query:"q" maxLength:"120" doc:"Fuzzy match on fencer name or club"`
	Status string `query:"status" enum:"pending,advanced,eliminated" doc:"Only fencers with this status"`
	Pool   int    `query:"pool" minimum:"1" doc:"Only fencers in this pool number"`
}

type PoolStageResultResponse struct {
	pool.PoolStanding
	CompetitorID string                `json:"competitor_id" format:"uuid"`
	FirstName    string                `json:"first_name"`
	LastName     string                `json:"last_name"`
	Club         *string               `json:"club" nullable:"true" doc:"Primary club, else team; null when the fencer has neither"`
	PoolNumber   int                   `json:"pool_number"`
	Status       PoolStageResultStatus `json:"status" enum:"pending,advanced,eliminated" doc:"pending until the tableau is drawn, then whether the fencer is in it"`
}

type PoolStageResultListOptions struct {
	Statuses    []PoolStageResultStatus `json:"statuses" doc:"Statuses present across the whole stage"`
	PoolNumbers []int                   `json:"pool_numbers" doc:"Pool numbers across the whole stage, ascending"`
}

type PoolStageResultListBody struct {
	Data    []PoolStageResultResponse  `json:"data" doc:"Ordered by stage-wide place"`
	Total   int64                      `json:"total" doc:"Fencers matching q, status and pool, ignoring the page"`
	Limit   int                        `json:"limit"`
	Offset  int                        `json:"offset"`
	Options PoolStageResultListOptions `json:"options" doc:"Filter choices for the whole stage, ignoring q, status, pool and the page"`
}

type PoolStageResultListOutput struct {
	Body PoolStageResultListBody
}

func newPoolStageResultResponse(row PoolStageResultRow) PoolStageResultResponse {
	return PoolStageResultResponse{
		PoolStanding: row.Standing,
		CompetitorID: row.Fencer.CompetitorID.String(),
		FirstName:    row.Fencer.FirstName,
		LastName:     row.Fencer.LastName,
		Club:         row.Fencer.Club,
		PoolNumber:   row.Fencer.PoolNumber,
		Status:       row.Status,
	}
}
