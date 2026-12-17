package pool

import (
	"time"

	"boutline/internal/utils"

	"github.com/google/uuid"
)

type PoolSheetListInput struct {
	// No format:"uuid": like the other list filters, a bad id is a 400 from utils.ParseUUID rather than Huma's 422.
	EventID      string `query:"event_id" doc:"Event whose pools to list; exactly one of event_id, tournament_id and ids is required"`
	TournamentID string `query:"tournament_id" doc:"Tournament whose pools to list, across its events; exactly one of event_id, tournament_id and ids is required"`
	IDs          string `query:"ids" doc:"Comma-separated pool IDs, such as a viewer's pinned pools; exactly one of event_id, tournament_id and ids is required"`
	Q            string `query:"q" maxLength:"120" doc:"Matches a pool by its title or by any of its fencers' names or clubs"`
	Fencer       string `query:"fencer" maxLength:"242" doc:"Pools with a fencer whose name contains this; long enough for two 120-character names in Last, First order"`
	Club         string `query:"club" maxLength:"120" doc:"Pools with a fencer whose club contains this"`
	Status       string `query:"status" enum:"upcoming,active,ended"`
	Number       int    `query:"number" minimum:"1" doc:"Pool number"`
	Sort         string `query:"sort" enum:"number,start_time,strip" default:"number" doc:"number keeps stage then pool order; start_time puts unscheduled pools last; strip orders naturally, unassigned last"`
	Limit        int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset       int    `query:"offset" default:"0" minimum:"0"`
}

type PoolSheetIDInput struct {
	ID string `path:"id" format:"uuid" doc:"Pool ID"`
}

type PoolStanding struct {
	Place           int     `json:"place" doc:"Shared by fencers tied on victory ratio, indicator, and touches scored"`
	Victories       int     `json:"victories"`
	Matches         int     `json:"matches" doc:"Ended bouts fenced"`
	VictoryRatio    float64 `json:"victory_ratio"`
	TouchesScored   int     `json:"touches_scored"`
	TouchesReceived int     `json:"touches_received"`
	Indicator       int     `json:"indicator" doc:"touches_scored minus touches_received"`
}

type PoolSheetFencer struct {
	CompetitorID string       `json:"competitor_id" format:"uuid"`
	Position     int          `json:"position" doc:"Row and column in the pool grid, from 1, in registration order (competitor created_at, then id)"`
	FirstName    string       `json:"first_name"`
	LastName     string       `json:"last_name"`
	Team         string       `json:"team"`
	Standing     PoolStanding `json:"standing"`
}

type PoolSheetReferee struct {
	ID        string `json:"id" format:"uuid"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
}

type PoolSheetBout struct {
	ID               string            `json:"id" format:"uuid"`
	Slot             int               `json:"slot" doc:"Position in the pool's bout order, from 1"`
	Status           string            `json:"status" enum:"upcoming,active,ended"`
	Competitor1ID    string            `json:"competitor_1_id" format:"uuid"`
	Competitor2ID    string            `json:"competitor_2_id" format:"uuid"`
	Competitor1Score int               `json:"competitor_1_score" doc:"Sum of non-revoked touches"`
	Competitor2Score int               `json:"competitor_2_score" doc:"Sum of non-revoked touches"`
	WinnerID         *string           `json:"winner_id" format:"uuid" doc:"Null until the bout ends, and for a tied score with no advantage"`
	Location         *string           `json:"location"`
	StartTime        *time.Time        `json:"start_time"`
	Referee          *PoolSheetReferee `json:"referee" doc:"Null when no referee is assigned"`
}

type PoolSheetResponse struct {
	ID          string            `json:"id" format:"uuid"`
	PoolStageID string            `json:"pool_stage_id" format:"uuid"`
	EventID     string            `json:"event_id" format:"uuid"`
	Number      int               `json:"number"`
	Strip       *string           `json:"strip"`
	Status      PoolSheetStatus   `json:"status" enum:"upcoming,active,ended" doc:"Derived from started_at and completed_at"`
	StartTime   *time.Time        `json:"start_time" doc:"Scheduled start"`
	StartedAt   *time.Time        `json:"started_at"`
	CompletedAt *time.Time        `json:"completed_at"`
	Referee     *PoolSheetReferee `json:"referee" doc:"Null when no referee is assigned"`
	Fencers     []PoolSheetFencer `json:"fencers" doc:"Ordered by position"`
	Bouts       []PoolSheetBout   `json:"bouts" doc:"Ordered by slot"`
}

type PoolSheetOutput struct {
	Body PoolSheetResponse
}

type PoolSheetListOptions struct {
	PoolNumbers []int    `json:"pool_numbers" doc:"Distinct pool numbers, ascending"`
	Fencers     []string `json:"fencers" doc:"Distinct fencer full names, ascending"`
	Clubs       []string `json:"clubs" doc:"Distinct non-empty clubs, ascending"`
}

type PoolSheetListBody struct {
	Data    []PoolSheetResponse  `json:"data"`
	Total   int64                `json:"total" doc:"Pools matching the filters, ignoring the page"`
	Limit   int                  `json:"limit"`
	Offset  int                  `json:"offset"`
	Options PoolSheetListOptions `json:"options" doc:"Filter choices over the requested event or ids, ignoring the filters, sort and page; empty past the first page"`
}

type PoolSheetListOutput struct {
	Body PoolSheetListBody
}

func newPoolSheetListOptions(rows PoolSheetOptionRows) PoolSheetListOptions {
	return PoolSheetListOptions{
		PoolNumbers: append([]int{}, rows.PoolNumbers...),
		Fencers:     append([]string{}, rows.Fencers...),
		Clubs:       append([]string{}, rows.Clubs...),
	}
}

func newPoolSheetResponse(pool PoolSheetPoolRow, fencers []PoolSheetFencerRow, bouts []PoolSheetBoutRow) PoolSheetResponse {
	competitorIDs := make([]uuid.UUID, 0, len(fencers))
	for _, fencer := range fencers {
		competitorIDs = append(competitorIDs, fencer.CompetitorID)
	}
	standings := RankPoolFencers(competitorIDs, bouts)

	wireFencers := make([]PoolSheetFencer, 0, len(fencers))
	for _, fencer := range fencers {
		wireFencers = append(wireFencers, PoolSheetFencer{
			CompetitorID: fencer.CompetitorID.String(),
			Position:     fencer.Position,
			FirstName:    fencer.FirstName,
			LastName:     fencer.LastName,
			Team:         fencer.Team,
			Standing:     standings[fencer.CompetitorID],
		})
	}

	wireBouts := make([]PoolSheetBout, 0, len(bouts))
	for _, bout := range bouts {
		wireBouts = append(wireBouts, PoolSheetBout{
			ID:               bout.ID.String(),
			Slot:             bout.Slot,
			Status:           bout.Status,
			Competitor1ID:    bout.Competitor1ID.String(),
			Competitor2ID:    bout.Competitor2ID.String(),
			Competitor1Score: bout.Competitor1Score,
			Competitor2Score: bout.Competitor2Score,
			WinnerID:         utils.OptionalUUIDString(poolSheetWinnerID(bout)),
			Location:         bout.Location,
			StartTime:        bout.StartTime,
			Referee:          newPoolSheetReferee(bout.RefereeID, bout.RefereeFirstName, bout.RefereeLastName),
		})
	}

	return PoolSheetResponse{
		ID:          pool.ID.String(),
		PoolStageID: pool.PoolStageID.String(),
		EventID:     pool.EventID.String(),
		Number:      pool.Number,
		Strip:       pool.Strip,
		Status:      pool.Status(),
		StartTime:   pool.StartTime,
		StartedAt:   pool.StartedAt,
		CompletedAt: pool.CompletedAt,
		Referee:     newPoolSheetReferee(pool.RefereeID, pool.RefereeFirstName, pool.RefereeLastName),
		Fencers:     wireFencers,
		Bouts:       wireBouts,
	}
}

// The referee columns come from a LEFT JOIN, so they are all null together.
func newPoolSheetReferee(id *uuid.UUID, firstName, lastName *string) *PoolSheetReferee {
	if id == nil || firstName == nil || lastName == nil {
		return nil
	}
	return &PoolSheetReferee{ID: id.String(), FirstName: *firstName, LastName: *lastName}
}
