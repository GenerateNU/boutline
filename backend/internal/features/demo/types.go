package demo

const defaultRefereeEmail = "jordan.lee@boutline.dev"

type ScenarioBody struct {
	Scenario     Scenario `json:"scenario" enum:"created,pools_started,pools_one_left,de_started,de_final" doc:"The moment to freeze the tournament at"`
	RefereeEmail string   `json:"referee_email,omitempty" default:"jordan.lee@boutline.dev" maxLength:"254" doc:"Account added to the tournament as its referee; it must already exist"`
}

type ScenarioInput struct {
	Body ScenarioBody
}

type FocusResponse struct {
	PoolID string `json:"pool_id,omitempty" format:"uuid" doc:"The pool to open, for a pool-stage scenario"`
	BoutID string `json:"bout_id,omitempty" format:"uuid" doc:"The next bout to fence"`
}

type ScenarioResponse struct {
	TournamentID string        `json:"tournament_id" format:"uuid"`
	EventID      string        `json:"event_id" format:"uuid"`
	Code         string        `json:"code" doc:"Join code spectators enter"`
	Name         string        `json:"name"`
	RefereeEmail string        `json:"referee_email" doc:"The account to sign in with on the referee's device"`
	Focus        FocusResponse `json:"focus"`
}

type ScenarioOutput struct {
	Body ScenarioResponse
}

func newScenarioResponse(plan ScenarioPlan, refereeEmail string) ScenarioResponse {
	response := ScenarioResponse{
		TournamentID: plan.Tournament.ID.String(),
		EventID:      plan.Event.ID.String(),
		Code:         plan.Tournament.Code,
		Name:         plan.Tournament.Name,
		RefereeEmail: refereeEmail,
	}
	if plan.Focus.PoolID != nil {
		response.Focus.PoolID = plan.Focus.PoolID.String()
	}
	if plan.Focus.BoutID != nil {
		response.Focus.BoutID = plan.Focus.BoutID.String()
	}

	return response
}
