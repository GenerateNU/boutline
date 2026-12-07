package competitor

import "time"

const birthdateLayout = time.DateOnly

type CompetitorResponse struct {
	ID            string     `json:"id" format:"uuid"`
	EventID       string     `json:"eventId" format:"uuid"`
	TournamentID  string     `json:"tournamentId,omitempty" format:"uuid"`
	FirstName     string     `json:"firstName"`
	LastName      string     `json:"lastName"`
	Gender        string     `json:"gender" enum:"F,M,O"`
	Birthdate     string     `json:"birthdate" format:"date"`
	Division      string     `json:"division"`
	Rating        string     `json:"rating" enum:"A,B,C,D,E,U"`
	RatingYear    *int16     `json:"ratingYear" nullable:"true"`
	PrimaryClub   *string    `json:"primaryClub" nullable:"true"`
	SecondaryClub *string    `json:"secondaryClub" nullable:"true"`
	MemberNumber  *string    `json:"memberNumber" nullable:"true"`
	AthleteID     *string    `json:"athleteId" nullable:"true" format:"uuid"`
	Team          string     `json:"team"`
	CheckedInAt   *time.Time `json:"checkedInAt" nullable:"true"`
	CreatedAt     time.Time  `json:"createdAt"`
	UpdatedAt     time.Time  `json:"updatedAt"`
}

func newCompetitorResponse(competitor Competitor, showMemberNumber bool) CompetitorResponse {
	var athleteID *string
	if competitor.AthleteID != nil {
		id := competitor.AthleteID.String()
		athleteID = &id
	}
	var memberNumber *string
	if showMemberNumber {
		memberNumber = competitor.MemberNumber
	}
	return CompetitorResponse{
		ID:            competitor.ID.String(),
		EventID:       competitor.EventID.String(),
		TournamentID:  competitor.TournamentID.String(),
		FirstName:     competitor.FirstName,
		LastName:      competitor.LastName,
		Gender:        string(competitor.Gender),
		Birthdate:     competitor.Birthdate.Format(birthdateLayout),
		Division:      competitor.Division,
		Rating:        string(competitor.Rating),
		RatingYear:    competitor.RatingYear,
		PrimaryClub:   competitor.PrimaryClub,
		SecondaryClub: competitor.SecondaryClub,
		MemberNumber:  memberNumber,
		AthleteID:     athleteID,
		Team:          competitor.Team,
		CheckedInAt:   competitor.CheckedInAt,
		CreatedAt:     competitor.CreatedAt,
		UpdatedAt:     competitor.UpdatedAt,
	}
}

type CompetitorIDInput struct {
	ID string `path:"id" format:"uuid" doc:"Competitor ID"`
}

type CompetitorOutput struct {
	Body CompetitorResponse
}

type CompetitorCreateBody struct {
	EventID   string `json:"eventId" format:"uuid" doc:"Event this competitor is entered in"`
	FirstName string `json:"firstName" minLength:"1" maxLength:"120" doc:"Competitor first name"`
	LastName  string `json:"lastName" minLength:"1" maxLength:"120" doc:"Competitor last name"`
	Gender    string `json:"gender" enum:"F,M,O" doc:"F, M, or O (other)"`
	Birthdate string `json:"birthdate" format:"date" doc:"Birthdate as YYYY-MM-DD"`
	Division  string `json:"division" minLength:"1" maxLength:"120" doc:"Home state"`

	Rating     string `json:"rating,omitempty" enum:"A,B,C,D,E,U" doc:"Rating; defaults to U (unrated)"`
	RatingYear *int16 `json:"ratingYear,omitempty" minimum:"0" maximum:"99" doc:"Year the rating was earned"`

	PrimaryClub   string `json:"primaryClub,omitempty" maxLength:"120" doc:"Primary club; omit if none"`
	SecondaryClub string `json:"secondaryClub,omitempty" maxLength:"120" doc:"Secondary club; omit if none"`
	MemberNumber  string `json:"memberNumber,omitempty" maxLength:"64" doc:"USA Fencing member number: 9 digits starting with 1; unique within an event"`

	Team string `json:"team,omitempty" maxLength:"120" doc:"Deprecated: use primaryClub"`
}

type CompetitorCreateInput struct {
	Body CompetitorCreateBody
}

type CompetitorCheckInBatchBody struct {
	TournamentID string   `json:"tournamentId" format:"uuid" doc:"Tournament the competitors belong to"`
	IDs          []string `json:"ids" format:"uuid" minItems:"1" maxItems:"5000" uniqueItems:"true" doc:"Competitor IDs to update"`
	CheckedIn    bool     `json:"checkedIn" doc:"true checks the competitors in now; false clears the check-in"`
}

type CompetitorCheckInBatchInput struct {
	Body CompetitorCheckInBatchBody
}

type CompetitorDeleteBatchBody struct {
	TournamentID string   `json:"tournamentId" format:"uuid" doc:"Tournament the competitors belong to"`
	IDs          []string `json:"ids" format:"uuid" minItems:"1" maxItems:"5000" uniqueItems:"true" doc:"Competitor IDs to delete"`
}

type CompetitorDeleteBatchInput struct {
	Body CompetitorDeleteBatchBody
}

type CompetitorCreateBatchBody struct {
	TournamentID string                 `json:"tournamentId" format:"uuid" doc:"Tournament the competitors are entered in"`
	Competitors  []CompetitorCreateBody `json:"competitors" minItems:"1" maxItems:"5000"`
}

type CompetitorCreateBatchInput struct {
	Body CompetitorCreateBatchBody
}

type CompetitorIDFailure struct {
	ID      string `json:"id" format:"uuid"`
	Message string `json:"message"`
}

type CompetitorIndexFailure struct {
	Index   int    `json:"index" doc:"0-based position in the request's competitors"`
	Message string `json:"message"`
}

type CompetitorIDBatchResult struct {
	Succeeded []string              `json:"succeeded" format:"uuid"`
	Failed    []CompetitorIDFailure `json:"failed"`
}

type CompetitorIDBatchOutput struct {
	Body CompetitorIDBatchResult
}

type CompetitorCreateBatchResult struct {
	Created []CompetitorResponse     `json:"created" doc:"In request order"`
	Failed  []CompetitorIndexFailure `json:"failed"`
}

type CompetitorCreateBatchOutput struct {
	Body CompetitorCreateBatchResult
}

type CompetitorUpdateBody struct {
	FirstName *string `json:"firstName,omitempty" minLength:"1" maxLength:"120" doc:"Competitor first name"`
	LastName  *string `json:"lastName,omitempty" minLength:"1" maxLength:"120" doc:"Competitor last name"`
	Gender    *string `json:"gender,omitempty" enum:"F,M,O" doc:"F, M, or O (other)"`
	Birthdate *string `json:"birthdate,omitempty" format:"date" doc:"Birthdate as YYYY-MM-DD"`
	Division  *string `json:"division,omitempty" minLength:"1" maxLength:"120" doc:"Home state"`

	Rating     *string `json:"rating,omitempty" enum:"A,B,C,D,E,U" doc:"Rating"`
	RatingYear *int16  `json:"ratingYear,omitempty" minimum:"0" maximum:"99" doc:"Year the rating was earned"`

	PrimaryClub   *string `json:"primaryClub,omitempty" maxLength:"120" doc:"Primary club; send an empty string to clear it"`
	SecondaryClub *string `json:"secondaryClub,omitempty" maxLength:"120" doc:"Secondary club; send an empty string to clear it"`
	MemberNumber  *string `json:"memberNumber,omitempty" maxLength:"64" doc:"USA Fencing member number: 9 digits starting with 1; send an empty string to clear it and unlink the athlete"`

	Team *string `json:"team,omitempty" maxLength:"120" doc:"Deprecated: use primaryClub"`

	CheckedIn *bool `json:"checkedIn,omitempty" doc:"true checks the fencer in now; false clears the check-in"`
}

type CompetitorUpdateInput struct {
	ID   string `path:"id" format:"uuid" doc:"Competitor ID"`
	Body CompetitorUpdateBody
}

// IDs has no format:"uuid" tag because Huma rejects an empty optional query
// string against that format; an empty value is validated by
// utils.ParseUUIDList only when it is actually set.
type CompetitorListInput struct {
	IDs          string `query:"ids" doc:"Comma-separated competitor IDs; omit to return every competitor"`
	Query        string `query:"q" maxLength:"120" doc:"Fuzzy match term; omit to return every competitor"`
	Limit        int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset       int    `query:"offset" default:"0" minimum:"0"`
	EventID      string `query:"eventId" format:"uuid" doc:"Only competitors in this event"`
	TournamentID string `query:"tournament_id" doc:"Only competitors entered in this tournament"`
	Rating       string `query:"rating" enum:"A,B,C,D,E,U" doc:"Only competitors with this rating"`
	Gender       string `query:"gender" enum:"F,M,O" doc:"Only competitors with this gender"`
	Birthdate    string `query:"birthdate" format:"date" doc:"Only competitors born on this date, as YYYY-MM-DD"`
	Division     string `query:"division" maxLength:"120" doc:"Only competitors in this division"`
	CheckedIn    string `query:"checkedIn" enum:"true,false" doc:"true lists only checked-in competitors, false only the rest"`
	Team         string `query:"team" maxLength:"120" doc:"Only competitors whose team contains this text; omit to return every competitor"`
	ExactTeam    bool   `query:"exactTeam" doc:"Match team exactly instead of as contained text"`
	Weapon       string `query:"weapon" enum:"foil,epee,sabre" doc:"Only competitors whose event uses this weapon"`
	AgeCategory  string `query:"ageCategory" enum:"y8,y10,y12,y14,cadet,junior,senior,veteran,open,u9,u11,u13,u15,u17,u18,u23,cadet_u16,veteran_40,veteran_40_59,veteran_abc,veteran_50,grand_veteran,veteran_60,veteran_70" doc:"Only competitors whose event is in this age category"`
}

type CompetitorListBody struct {
	Data      []CompetitorResponse `json:"data"`
	Total     int64                `json:"total" doc:"Rows matching the filter, ignoring the page"`
	CheckedIn int64                `json:"checkedIn" doc:"How many of the matching rows are checked in"`
	Limit     int                  `json:"limit"`
	Offset    int                  `json:"offset"`
}

type CompetitorListOutput struct {
	Body CompetitorListBody
}

type TeamResponse struct {
	Name            string `json:"name"`
	CompetitorCount int64  `json:"competitorCount"`
}

type TeamListInput struct {
	TournamentID string `path:"id" format:"uuid" doc:"Tournament ID"`
	Query        string `query:"q" maxLength:"120" doc:"Fuzzy match term; omit to return every club"`
	Limit        int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset       int    `query:"offset" default:"0" minimum:"0"`
}

type ClubListInput struct {
	Query  string `query:"q" maxLength:"120" doc:"Fuzzy match term; omit to return every club"`
	Limit  int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset int    `query:"offset" default:"0" minimum:"0"`
}

type TeamListBody struct {
	Data   []TeamResponse `json:"data"`
	Total  int64          `json:"total" doc:"Clubs matching the filter, ignoring the page"`
	Limit  int            `json:"limit"`
	Offset int            `json:"offset"`
}

type TeamListOutput struct {
	Body TeamListBody
}
