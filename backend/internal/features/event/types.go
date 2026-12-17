package event

import "time"

type EventResponse struct {
	ID              string            `json:"id" format:"uuid"`
	TournamentID    string            `json:"tournament_id" format:"uuid"`
	Format          EventFormat       `json:"format"`
	Name            string            `json:"name"`
	Status          EventStatus       `json:"status" enum:"upcoming,active,ended"`
	Type            *EventType        `json:"type" enum:"individual,team"`
	Weapon          *EventWeapon      `json:"weapon" enum:"foil,epee,sabre"`
	Gender          *EventGender      `json:"gender" enum:"male,female,other"`
	AgeCategory     *EventAgeCategory `json:"age_category" enum:"y8,y10,y12,y14,cadet,junior,senior,veteran,open,u9,u11,u13,u15,u17,u18,u23,cadet_u16,veteran_40,veteran_40_59,veteran_abc,veteran_50,grand_veteran,veteran_60,veteran_70"`
	RatingLimit     *EventRatingLimit `json:"rating_limit" enum:"open,div_1a,c_and_above,b_and_under,c_and_under,d_and_under,e_and_under,unrated"`
	Qualifier       bool              `json:"qualifier"`
	CompetitorCount int64             `json:"competitor_count" doc:"Competitors entered in the event"`
	StartTime       *time.Time        `json:"start_time" doc:"Scheduled start, if one was set"`
	StartedAt       *time.Time        `json:"started_at" doc:"When the event actually went active"`
	CompletedAt     *time.Time        `json:"completed_at"`
	CreatedAt       time.Time         `json:"created_at"`
	UpdatedAt       time.Time         `json:"updated_at"`
}

func newEventResponse(event Event, competitorCount int64) EventResponse {
	return EventResponse{
		ID:              event.ID.String(),
		TournamentID:    event.TournamentID.String(),
		Format:          event.Format,
		Name:            event.Name,
		Status:          event.Status,
		Type:            event.Type,
		Weapon:          event.Weapon,
		Gender:          event.Gender,
		AgeCategory:     event.AgeCategory,
		RatingLimit:     event.RatingLimit,
		Qualifier:       event.Qualifier,
		CompetitorCount: competitorCount,
		StartTime:       event.StartTime,
		StartedAt:       event.StartedAt,
		CompletedAt:     event.CompletedAt,
		CreatedAt:       event.CreatedAt,
		UpdatedAt:       event.UpdatedAt,
	}
}

type EventCreateBody struct {
	TournamentID string            `json:"tournament_id" format:"uuid" doc:"Tournament this event belongs to"`
	Name         string            `json:"name" minLength:"1" maxLength:"200"`
	Type         *EventType        `json:"type,omitempty" enum:"individual,team"`
	Weapon       *EventWeapon      `json:"weapon,omitempty" enum:"foil,epee,sabre"`
	Gender       *EventGender      `json:"gender,omitempty" enum:"male,female,other"`
	AgeCategory  *EventAgeCategory `json:"age_category,omitempty" enum:"y8,y10,y12,y14,cadet,junior,senior,veteran,open,u9,u11,u13,u15,u17,u18,u23,cadet_u16,veteran_40,veteran_40_59,veteran_abc,veteran_50,grand_veteran,veteran_60,veteran_70"`
	RatingLimit  *EventRatingLimit `json:"rating_limit,omitempty" enum:"open,div_1a,c_and_above,b_and_under,c_and_under,d_and_under,e_and_under,unrated"`
	Qualifier    *bool             `json:"qualifier,omitempty"`
	StartTime    *time.Time        `json:"start_time,omitempty" doc:"Scheduled start"`
}

type EventCreateInput struct {
	Body EventCreateBody
}

type EventIDInput struct {
	ID string `path:"id" format:"uuid" doc:"Event ID"`
}

type EventUpdateBody struct {
	Name        *string           `json:"name,omitempty" minLength:"1" maxLength:"200"`
	Type        *EventType        `json:"type,omitempty" enum:"individual,team"`
	Weapon      *EventWeapon      `json:"weapon,omitempty" enum:"foil,epee,sabre"`
	Gender      *EventGender      `json:"gender,omitempty" enum:"male,female,other"`
	AgeCategory *EventAgeCategory `json:"age_category,omitempty" enum:"y8,y10,y12,y14,cadet,junior,senior,veteran,open,u9,u11,u13,u15,u17,u18,u23,cadet_u16,veteran_40,veteran_40_59,veteran_abc,veteran_50,grand_veteran,veteran_60,veteran_70"`
	RatingLimit *EventRatingLimit `json:"rating_limit,omitempty" enum:"open,div_1a,c_and_above,b_and_under,c_and_under,d_and_under,e_and_under,unrated"`
	Qualifier   *bool             `json:"qualifier,omitempty"`
	StartTime   *time.Time        `json:"start_time,omitempty" doc:"New scheduled start"`
	Clear       []string          `json:"clear,omitempty" enum:"type,age_category,rating_limit" uniqueItems:"true" doc:"Settings to set back to empty; a field can't be both set and cleared"`
}

type EventUpdateInput struct {
	ID   string `path:"id" format:"uuid" doc:"Event ID"`
	Body EventUpdateBody
}

// TournamentID has no format:"uuid" tag because Huma rejects an empty
// optional query string against that format; an empty value is validated by
// utils.ParseUUID only when it is actually set.
type EventListInput struct {
	TournamentID string      `query:"tournament_id" doc:"Filter by tournament"`
	Status       EventStatus `query:"status" enum:"upcoming,active,ended" doc:"Filter by status"`
	Limit        int         `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset       int         `query:"offset" default:"0" minimum:"0"`
}

type EventOutput struct {
	Body EventResponse
}

type EventListBody struct {
	Data   []EventResponse `json:"data"`
	Total  int64           `json:"total" doc:"Rows matching the filter, ignoring the page"`
	Limit  int             `json:"limit"`
	Offset int             `json:"offset"`
}

type CompetitorEventsInput struct {
	ID string `path:"id" format:"uuid" doc:"Competitor ID"`
}

type CompetitorEventsBody struct {
	Data []EventResponse `json:"data"`
}

type CompetitorEventsOutput struct {
	Body CompetitorEventsBody
}

type EventListOutput struct {
	Body EventListBody
}
