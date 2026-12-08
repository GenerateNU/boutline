package demo

import "time"

type ListDemoTournamentsInput struct {
	Limit  int `query:"limit" default:"5" minimum:"1" maximum:"20" doc:"Page size"`
	Offset int `query:"offset" minimum:"0" doc:"Rows to skip"`
}

type DemoTournamentSummary struct {
	TournamentID string    `json:"tournament_id" format:"uuid"`
	EventID      string    `json:"event_id" format:"uuid"`
	Code         string    `json:"code" doc:"Join code spectators enter"`
	Name         string    `json:"name"`
	RefereeEmail string    `json:"referee_email" doc:"The account to sign in with on the referee's device"`
	CreatedAt    time.Time `json:"created_at"`
}

type DemoTournamentList struct {
	Data   []DemoTournamentSummary `json:"data"`
	Total  int64                   `json:"total" doc:"Demos the caller is staff on, ignoring the page"`
	Limit  int                     `json:"limit"`
	Offset int                     `json:"offset"`
}

type ListDemoTournamentsOutput struct {
	Body DemoTournamentList
}

type DemoTournamentInput struct {
	ID string `path:"id" format:"uuid" doc:"Tournament ID"`
}

type DemoTournamentState struct {
	DemoTournamentSummary
	Stage    StoryStage    `json:"stage" enum:"setup,pools,pools_done,tableau,final,finished" doc:"How far the demo has got"`
	Focus    FocusResponse `json:"focus" doc:"Where to carry on from"`
	CanReset bool          `json:"can_reset" doc:"Whether the caller may reset the demo to another scenario"`
}

type DemoTournamentOutput struct {
	Body DemoTournamentState
}

type ResetDemoBody struct {
	Scenario Scenario `json:"scenario" enum:"created,pools_started,pools_one_left,de_started,de_final" doc:"The moment to reset the demo to"`
}

type ResetDemoInput struct {
	ID   string `path:"id" format:"uuid" doc:"Tournament ID"`
	Body ResetDemoBody
}

func newDemoTournamentSummary(row DemoTournamentRow) DemoTournamentSummary {
	return DemoTournamentSummary{
		TournamentID: row.TournamentID.String(),
		EventID:      row.EventID.String(),
		Code:         row.Code,
		Name:         row.Name,
		RefereeEmail: row.RefereeEmail,
		CreatedAt:    row.CreatedAt,
	}
}

func newFocusResponse(focus Focus) FocusResponse {
	var response FocusResponse
	if focus.PoolID != nil {
		response.PoolID = focus.PoolID.String()
	}
	if focus.BoutID != nil {
		response.BoutID = focus.BoutID.String()
	}

	return response
}
