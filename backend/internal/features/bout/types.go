package bout

import (
	"time"

	"boutline/internal/utils"
)

type BoutResponse struct {
	ID                    string       `json:"id" format:"uuid"`
	TournamentID          string       `json:"tournament_id" format:"uuid"`
	RefereeID             *string      `json:"referee_id" format:"uuid" doc:"Null until a referee is assigned"`
	PoolID                *string      `json:"pool_id" format:"uuid" doc:"Null for a bout outside the pool stage"`
	DirectEliminationID   *string      `json:"direct_elimination_id" format:"uuid" doc:"Null for a bout outside the direct elimination"`
	Slot                  *int         `json:"slot" doc:"1-based position in its pool's bout order or its tableau round; null for a bout in neither"`
	Competitor1ID         string       `json:"competitor_1_id" format:"uuid"`
	Competitor2ID         string       `json:"competitor_2_id" format:"uuid"`
	Location              *string      `json:"location"`
	StartTime             *time.Time   `json:"start_time" doc:"Scheduled start, if one was set"`
	StartedAt             *time.Time   `json:"started_at" doc:"When the bout actually went active"`
	CompletedAt           *time.Time   `json:"completed_at"`
	TimeLimitSeconds      *int         `json:"time_limit_seconds"`
	ClockElapsedMs        int64        `json:"clock_elapsed_ms" doc:"How much of the time limit the referee's clock has run"`
	OvertimeStartedAt     *time.Time   `json:"overtime_started_at" doc:"Null until overtime starts"`
	AdvantageCompetitorID *string      `json:"advantage_competitor_id" format:"uuid" doc:"The fencer with priority; null until overtime starts"`
	RefereeMode           *RefereeMode `json:"referee_mode" enum:"timed,untimed,result" doc:"How the referee chose to referee the bout; null until they choose"`
	PointsToWin           int          `json:"points_to_win"`
	GroupNumber           int          `json:"group_number"`
	Status                BoutStatus   `json:"status" enum:"upcoming,active,ended"`
	CreatedAt             time.Time    `json:"created_at"`
	UpdatedAt             time.Time    `json:"updated_at"`
}

func NewBoutResponse(bout Bout) BoutResponse {
	return BoutResponse{
		ID:                    bout.ID.String(),
		TournamentID:          bout.TournamentID.String(),
		RefereeID:             utils.OptionalUUIDString(bout.RefereeID),
		PoolID:                utils.OptionalUUIDString(bout.PoolID),
		DirectEliminationID:   utils.OptionalUUIDString(bout.DirectEliminationID),
		Slot:                  bout.Slot,
		Competitor1ID:         bout.Competitor1ID.String(),
		Competitor2ID:         bout.Competitor2ID.String(),
		Location:              bout.Location,
		StartTime:             bout.StartTime,
		StartedAt:             bout.StartedAt,
		CompletedAt:           bout.CompletedAt,
		TimeLimitSeconds:      bout.TimeLimitSeconds,
		ClockElapsedMs:        bout.ClockElapsedMs,
		OvertimeStartedAt:     bout.OvertimeStartedAt,
		AdvantageCompetitorID: utils.OptionalUUIDString(bout.AdvantageCompetitorID),
		RefereeMode:           bout.RefereeMode,
		PointsToWin:           bout.PointsToWin,
		GroupNumber:           bout.GroupNumber,
		Status:                bout.Status,
		CreatedAt:             bout.CreatedAt,
		UpdatedAt:             bout.UpdatedAt,
	}
}

type BoutCreateBody struct {
	TournamentID     string     `json:"tournament_id" format:"uuid" doc:"Tournament this bout belongs to"`
	RefereeID        *string    `json:"referee_id,omitempty" format:"uuid" doc:"Can be assigned later, but a bout needs one to start"`
	PoolID           *string    `json:"pool_id,omitempty" format:"uuid" doc:"Pool this bout is fought in, if any"`
	Competitor1ID    string     `json:"competitor_1_id" format:"uuid"`
	Competitor2ID    string     `json:"competitor_2_id" format:"uuid"`
	PointsToWin      int        `json:"points_to_win" minimum:"1"`
	Location         *string    `json:"location,omitempty" maxLength:"200"`
	StartTime        *time.Time `json:"start_time,omitempty" doc:"Scheduled start"`
	TimeLimitSeconds *int       `json:"time_limit_seconds,omitempty" minimum:"1"`
	GroupNumber      int        `json:"group_number,omitempty" minimum:"0"`
}

type BoutCreateInput struct {
	Body BoutCreateBody
}

type BoutIDInput struct {
	ID string `path:"id" format:"uuid" doc:"Bout ID"`
}

type BoutUpdateBody struct {
	RefereeID        *string    `json:"referee_id,omitempty" doc:"Referee to assign; an empty string unassigns them"`
	Competitor1ID    *string    `json:"competitor_1_id,omitempty" format:"uuid"`
	Competitor2ID    *string    `json:"competitor_2_id,omitempty" format:"uuid"`
	PointsToWin      *int       `json:"points_to_win,omitempty" minimum:"1"`
	Location         *string    `json:"location,omitempty" maxLength:"200"`
	StartTime        *time.Time `json:"start_time,omitempty" doc:"New scheduled start"`
	TimeLimitSeconds *int       `json:"time_limit_seconds,omitempty" minimum:"1"`
	GroupNumber      *int       `json:"group_number,omitempty" minimum:"0"`
}

type BoutUpdateInput struct {
	ID   string `path:"id" format:"uuid" doc:"Bout ID"`
	Body BoutUpdateBody
}

type BoutRefereeModeBody struct {
	RefereeMode RefereeMode `json:"referee_mode" enum:"timed,untimed,result"`
}

type BoutRefereeModeInput struct {
	ID   string `path:"id" format:"uuid" doc:"Bout ID"`
	Body BoutRefereeModeBody
}

type BoutClockBody struct {
	ElapsedMs  int64     `json:"elapsed_ms" minimum:"0" doc:"Time the clock has run so far"`
	RecordedAt time.Time `json:"recorded_at" doc:"When the referee's screen read this time; a save recorded before the stored one is ignored"`
}

type BoutClockInput struct {
	ID   string `path:"id" format:"uuid" doc:"Bout ID"`
	Body BoutClockBody
}

// TournamentID, PoolID, and IDs have no format:"uuid" tag because Huma rejects an
// empty optional query string against that format; an empty value is validated by
// utils.ParseUUID or utils.ParseUUIDList only when it is actually set.
type BoutListInput struct {
	TournamentID string     `query:"tournament_id" doc:"Filter by tournament"`
	PoolID       string     `query:"pool_id" doc:"Filter by pool"`
	IDs          string     `query:"ids" doc:"Comma-separated bout IDs; omit to return every bout"`
	Status       BoutStatus `query:"status" enum:"upcoming,active,ended" doc:"Filter by status"`
	Limit        int        `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset       int        `query:"offset" default:"0" minimum:"0"`
}

type BoutOutput struct {
	Body BoutResponse
}

type BoutListBody struct {
	Data   []BoutResponse `json:"data"`
	Total  int64          `json:"total" doc:"Rows matching the filter, ignoring the page"`
	Limit  int            `json:"limit"`
	Offset int            `json:"offset"`
}

type BoutListOutput struct {
	Body BoutListBody
}

type CompetitorBoutsInput struct {
	ID string `path:"id" format:"uuid" doc:"Competitor ID"`
}

type OpponentResponse struct {
	ID        string `json:"id" format:"uuid"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
}

// CompetitorBoutResponse is one bout from the competitor's side: Score is theirs
// and OpponentScore the other fencer's.
type CompetitorBoutResponse struct {
	ID            string           `json:"id" format:"uuid"`
	Status        BoutStatus       `json:"status" enum:"upcoming,active,ended"`
	PoolID        *string          `json:"pool_id" format:"uuid" doc:"Set for a pool bout"`
	PoolNumber    *int             `json:"pool_number" doc:"Set for a pool bout"`
	RoundSize     *int             `json:"round_size" doc:"Set for a tableau bout: 8 for the table of 8, 2 for the final"`
	Slot          *int             `json:"slot"`
	Location      *string          `json:"location"`
	Opponent      OpponentResponse `json:"opponent"`
	Score         *int             `json:"score" doc:"Null until the bout starts"`
	OpponentScore *int             `json:"opponent_score" doc:"Null until the bout starts"`
}

type CompetitorBoutsBody struct {
	Data []CompetitorBoutResponse `json:"data"`
}

type CompetitorBoutsOutput struct {
	Body CompetitorBoutsBody
}

func newCompetitorBoutResponse(row CompetitorBoutRow) CompetitorBoutResponse {
	resp := CompetitorBoutResponse{
		ID:         row.ID.String(),
		Status:     row.Status,
		PoolID:     utils.OptionalUUIDString(row.PoolID),
		PoolNumber: row.PoolNumber,
		RoundSize:  row.RoundSize,
		Slot:       row.Slot,
		Location:   row.Location,
		Opponent: OpponentResponse{
			ID: row.OpponentID.String(), FirstName: row.OpponentFirstName, LastName: row.OpponentLastName,
		},
	}
	if row.Status != BoutStatusUpcoming {
		score, opponentScore := row.Score, row.OpponentScore
		resp.Score, resp.OpponentScore = &score, &opponentScore
	}

	return resp
}

type RefereePlaceBody struct {
	PoolID *string `json:"pool_id,omitempty" format:"uuid" doc:"Required, except for a from bout outside any pool (a tableau bout)"`
	BoutID *string `json:"bout_id,omitempty" doc:"A bout of the pool; omit for the whole pool"`
}

type RefereeMoveBody struct {
	From *RefereePlaceBody `json:"from,omitempty" doc:"What they hold now, cleared if it's still theirs; omit to only assign"`
	To   RefereePlaceBody  `json:"to"`
}

type RefereeMoveInput struct {
	TournamentID string `path:"tournament_id" format:"uuid"`
	UserID       string `path:"user_id" format:"uuid"`
	Body         RefereeMoveBody
}
