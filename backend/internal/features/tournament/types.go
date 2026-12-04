package tournament

import (
	"time"

	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"
)

type TournamentResponse struct {
	ID                   string                             `json:"id" format:"uuid"`
	Name                 string                             `json:"name"`
	Visibility           TournamentVisibility               `json:"visibility" enum:"private,public"`
	Code                 string                             `json:"code" doc:"Join code, always uppercase"`
	Status               TournamentStatus                   `json:"status" enum:"pending,active,ended"`
	CreatedBy            string                             `json:"created_by" format:"uuid"`
	City                 *string                            `json:"city" doc:"Where the tournament is held, if set"`
	Country              *string                            `json:"country" doc:"ISO 3166-1 alpha-2 code, uppercase; null when unset"`
	Venue                *string                            `json:"venue" doc:"Venue name, if set"`
	Latitude             *float64                           `json:"latitude" doc:"Picked location's latitude; null when no location was picked"`
	Longitude            *float64                           `json:"longitude" doc:"Picked location's longitude; null when no location was picked"`
	StateCode            *string                            `json:"state_code" doc:"USPS code where the geocoder had one; null outside the US"`
	SanctioningAuthority *TournamentSanctioningAuthority    `json:"sanctioning_authority" enum:"askfred,usa_fencing,fie,other" doc:"Body that sanctions the tournament; null when unset"`
	StartTime            *time.Time                         `json:"start_time" doc:"Scheduled start, if one was set"`
	StartedAt            *time.Time                         `json:"started_at" doc:"When the tournament actually went active"`
	CompletedAt          *time.Time                         `json:"completed_at"`
	CreatedAt            time.Time                          `json:"created_at"`
	UpdatedAt            time.Time                          `json:"updated_at"`
	Role                 *tournamentuser.TournamentUserRole `json:"role" enum:"referee,admin" doc:"The signed-in caller's role in this tournament. Only the list sets it; null when signed out or not staff."`
}

func NewTournamentResponse(tournament Tournament) TournamentResponse {
	return TournamentResponse{
		ID:                   tournament.ID.String(),
		Name:                 tournament.Name,
		Visibility:           tournament.Visibility,
		Code:                 tournament.Code,
		Status:               tournament.Status,
		CreatedBy:            tournament.CreatedBy.String(),
		City:                 tournament.City,
		Country:              tournament.Country,
		Venue:                tournament.Venue,
		Latitude:             tournament.Latitude,
		Longitude:            tournament.Longitude,
		StateCode:            tournament.StateCode,
		SanctioningAuthority: tournament.SanctioningAuthority,
		StartTime:            tournament.StartTime,
		StartedAt:            tournament.StartedAt,
		CompletedAt:          tournament.CompletedAt,
		CreatedAt:            tournament.CreatedAt,
		UpdatedAt:            tournament.UpdatedAt,
	}
}

type TournamentCreateBody struct {
	Name                 string                          `json:"name" minLength:"1" maxLength:"120" doc:"Display name for the tournament"`
	Visibility           TournamentVisibility            `json:"visibility,omitempty" enum:"private,public" doc:"Defaults to private"`
	StartTime            *time.Time                      `json:"start_time,omitempty" doc:"Scheduled start"`
	Venue                string                          `json:"venue,omitempty" maxLength:"120"`
	Location             *LocationBody                   `json:"location,omitempty" doc:"The picked place; omit for a tournament with no location"`
	SanctioningAuthority *TournamentSanctioningAuthority `json:"sanctioning_authority,omitempty" enum:"askfred,usa_fencing,fie,other"`
	// Temporary compatibility shim: the frontend on main still sends the old
	// top-level city field. Accepted so its requests don't 422, never read.
	// Remove once that caller sends location instead.
	City string `json:"city,omitempty" maxLength:"120" deprecated:"true" doc:"Ignored; send location instead"`
}

type TournamentCreateInput struct {
	Body TournamentCreateBody
}

type TournamentIDInput struct {
	ID string `path:"id" format:"uuid" doc:"Tournament ID"`
}

type TournamentRoleResponse struct {
	Role *tournamentuser.TournamentUserRole `json:"role" enum:"referee,admin" doc:"The caller's role in this tournament; null when they hold none"`
}

type TournamentRoleOutput struct {
	Body TournamentRoleResponse
}

type TournamentCodeInput struct {
	Code string `path:"code" minLength:"6" doc:"Join code, case-insensitive"`
}

type TournamentUpdateBody struct {
	Name                 *string                         `json:"name,omitempty" minLength:"1" maxLength:"120" doc:"New name"`
	Visibility           *TournamentVisibility           `json:"visibility,omitempty" enum:"private,public" doc:"New visibility"`
	StartTime            *time.Time                      `json:"start_time,omitempty" doc:"New scheduled start"`
	Venue                *string                         `json:"venue,omitempty" maxLength:"120" doc:"send an empty string to clear it"`
	Location             OptionalLocation                `json:"location,omitempty" doc:"Replaces the whole picked location; null clears it; omit to leave it alone"`
	SanctioningAuthority *TournamentSanctioningAuthority `json:"sanctioning_authority,omitempty" enum:"askfred,usa_fencing,fie,other" doc:"New sanctioning authority"`
	// Temporary compatibility shim: the frontend on main still sends the old
	// top-level city field. Accepted so its requests don't 422, never read.
	// Remove once that caller sends location instead.
	City string `json:"city,omitempty" maxLength:"120" deprecated:"true" doc:"Ignored; send location instead"`
}

type TournamentUpdateInput struct {
	ID   string `path:"id" format:"uuid" doc:"Tournament ID"`
	Body TournamentUpdateBody
}

type TournamentListInput struct {
	Status TournamentStatus `query:"status" enum:"pending,active,ended" doc:"Filter by status"`
	Query  string           `query:"q" maxLength:"120" doc:"Fuzzy match against the tournament name; omit to return every tournament"`
	Limit  int              `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset int              `query:"offset" default:"0" minimum:"0"`

	StartFrom  time.Time            `query:"start_from" doc:"Inclusive lower bound on start_time (RFC3339); rows without a start_time are excluded when a bound is set"`
	StartTo    time.Time            `query:"start_to" doc:"Exclusive upper bound on start_time (RFC3339); rows without a start_time are excluded when a bound is set"`
	Visibility TournamentVisibility `query:"visibility" enum:"public,private" doc:"Filter by visibility; omit for all"`
	Club       string               `query:"club" maxLength:"120" doc:"Only tournaments with a competitor whose primary or secondary club contains this text; omit to return every tournament"`
	Country    string               `query:"country" pattern:"^[A-Z]{2}$" doc:"Only tournaments in this country (exact ISO 3166-1 alpha-2 code)"`
	Mine       bool                 `query:"mine" doc:"Only tournaments the signed-in caller created or is staff in (admin or referee); requires a signed-in caller"`

	State string `query:"state" pattern:"^([A-Za-z]{2})?$" doc:"Only tournaments whose picked location is in this USPS state; case-insensitive, since this travels in shareable links"`
	// lat/lon are combined here so "not given" is a valid value, couldn't do that with two float fields
	Near     string  `query:"near" maxLength:"50" doc:"A point as \"latitude,longitude\" to measure a radius from; a tournament with no location is never nearby"`
	RadiusMi float64 `query:"radius_mi" minimum:"1" maximum:"3000" doc:"Great-circle radius in miles around near; defaults to 100"`
}

type TournamentCountryListInput struct {
	Visibility TournamentVisibility `query:"visibility" enum:"public,private" doc:"Only count tournaments with this visibility; omit for all"`
	Limit      int                  `query:"limit" default:"250" minimum:"1" maximum:"250"`
	Offset     int                  `query:"offset" default:"0" minimum:"0"`
}

type TournamentCountryResponse struct {
	Code            string `json:"code" doc:"ISO 3166-1 alpha-2 code"`
	TournamentCount int64  `json:"tournament_count"`
}

type TournamentCountryListBody struct {
	Data   []TournamentCountryResponse `json:"data"`
	Total  int64                       `json:"total" doc:"Distinct countries, ignoring the page"`
	Limit  int                         `json:"limit"`
	Offset int                         `json:"offset"`
}

type TournamentCountryListOutput struct {
	Body TournamentCountryListBody
}

type TournamentOutput struct {
	Body TournamentResponse
}

type TournamentListBody struct {
	Data   []TournamentResponse `json:"data"`
	Total  int64                `json:"total" doc:"Rows matching the filter, ignoring the page"`
	Limit  int                  `json:"limit"`
	Offset int                  `json:"offset"`
}

type TournamentListOutput struct {
	Body TournamentListBody
}

type TournamentUserResponse struct {
	UserID       string                            `json:"user_id" format:"uuid"`
	TournamentID string                            `json:"tournament_id" format:"uuid"`
	Role         tournamentuser.TournamentUserRole `json:"role" enum:"referee,admin"`
	CreatedAt    time.Time                         `json:"created_at"`
	UpdatedAt    time.Time                         `json:"updated_at"`
}

func newTournamentUserResponse(membership tournamentuser.TournamentUser) TournamentUserResponse {
	return TournamentUserResponse{
		UserID:       membership.UserID.String(),
		TournamentID: membership.TournamentID.String(),
		Role:         membership.Role,
		CreatedAt:    membership.CreatedAt,
		UpdatedAt:    membership.UpdatedAt,
	}
}

// The list's row: the membership plus what the list query joins in.
type TournamentMemberResponse struct {
	TournamentUserResponse
	FirstName  string                      `json:"first_name"`
	LastName   string                      `json:"last_name"`
	Email      *string                     `json:"email,omitempty" doc:"Only for the tournament's admins"`
	Status     tournamentuser.MemberStatus `json:"status" enum:"available,scheduled,occupied" doc:"occupied: running a pool or refereeing an active bout; scheduled: down for an upcoming bout or unfinished pool; else available"`
	Assignment *TournamentMemberAssignment `json:"assignment" doc:"The bout they're refereeing now, else the next one they're down for; null when none"`
}

type TournamentMemberFencer struct {
	CompetitorID string  `json:"competitor_id" format:"uuid"`
	FirstName    string  `json:"first_name"`
	LastName     string  `json:"last_name"`
	Club         *string `json:"club"`
	Score        *int    `json:"score" doc:"Non-revoked touches; null while the bout is upcoming"`
}

type TournamentMemberAssignment struct {
	BoutID      string                   `json:"bout_id" format:"uuid"`
	BoutStatus  string                   `json:"bout_status" enum:"upcoming,active"`
	EventID     string                   `json:"event_id" format:"uuid"`
	EventName   string                   `json:"event_name"`
	PoolID      *string                  `json:"pool_id" format:"uuid" doc:"Null for a tableau bout"`
	PoolNumber  *int                     `json:"pool_number" doc:"Null for a tableau bout"`
	PoolReferee bool                     `json:"pool_referee" doc:"The member referees the whole pool, so unassigning them clears the pool rather than this bout"`
	RoundSize   *int                     `json:"round_size" doc:"Fencers in the tableau round; null for a pool bout"`
	BoutNumber  int                      `json:"bout_number" doc:"The bout's slot in its pool or tableau round"`
	BoutCount   int                      `json:"bout_count" doc:"Bouts in that pool or tableau round"`
	Strip       *string                  `json:"strip"`
	StartTime   *time.Time               `json:"start_time"`
	Fencers     []TournamentMemberFencer `json:"fencers" doc:"Competitor 1 first"`
}

func newTournamentMemberAssignment(assignment tournamentuser.MemberAssignment) TournamentMemberAssignment {
	fencers := make([]TournamentMemberFencer, 0, len(assignment.Fencers))
	for _, fencer := range assignment.Fencers {
		fencers = append(fencers, TournamentMemberFencer{
			CompetitorID: fencer.CompetitorID.String(),
			FirstName:    fencer.FirstName,
			LastName:     fencer.LastName,
			Club:         fencer.Club,
			Score:        fencer.Score,
		})
	}

	return TournamentMemberAssignment{
		BoutID:      assignment.BoutID.String(),
		BoutStatus:  assignment.BoutStatus,
		EventID:     assignment.EventID.String(),
		EventName:   assignment.EventName,
		PoolID:      utils.OptionalUUIDString(assignment.PoolID),
		PoolNumber:  assignment.PoolNumber,
		PoolReferee: assignment.PoolReferee,
		RoundSize:   assignment.RoundSize,
		BoutNumber:  assignment.BoutNumber,
		BoutCount:   assignment.BoutCount,
		Strip:       assignment.Strip,
		StartTime:   assignment.StartTime,
		Fencers:     fencers,
	}
}

func newTournamentMemberResponse(member tournamentuser.TournamentMember, showEmail bool) TournamentMemberResponse {
	resp := TournamentMemberResponse{
		TournamentUserResponse: newTournamentUserResponse(member.TournamentUser),
		FirstName:              member.FirstName,
		LastName:               member.LastName,
		Status:                 member.Status,
	}
	if member.Assignment != nil {
		assignment := newTournamentMemberAssignment(*member.Assignment)
		resp.Assignment = &assignment
	}
	if showEmail {
		resp.Email = &member.Email
	}

	return resp
}

type TournamentUserAddBody struct {
	UserID string                            `json:"user_id" format:"uuid" doc:"User to add to the tournament"`
	Role   tournamentuser.TournamentUserRole `json:"role" enum:"referee,admin" doc:"Role the user holds in this tournament"`
}

type TournamentUserAddInput struct {
	TournamentID string `path:"id" format:"uuid" doc:"Tournament ID"`
	Body         TournamentUserAddBody
}

// Pool, Event and Bout have no format:"uuid", since Huma rejects an empty optional
// query string against that format; the service parses them only when set.
type TournamentUserListInput struct {
	TournamentID string                            `path:"id" format:"uuid" doc:"Tournament ID"`
	Role         tournamentuser.TournamentUserRole `query:"role" enum:"referee,admin" doc:"Filter by role; omit for all"`
	Query        string                            `query:"q" maxLength:"120" doc:"Fuzzy match against the member's full name; omit to return every member"`
	Email        string                            `query:"email" maxLength:"254" doc:"Substring of the member's email, ignoring case; tournament admins only"`
	Pool         string                            `query:"pool" doc:"Pool ID: only members refereeing that pool or one of its bouts; omit for any"`
	Event        string                            `query:"event" doc:"Event ID: only members refereeing a pool or bout of that event; omit for any"`
	Bout         string                            `query:"bout" doc:"Bout ID: only the member refereeing that bout; omit for any"`
	Status       tournamentuser.MemberStatus       `query:"status" enum:"available,scheduled,occupied" doc:"Filter by status; omit for all"`
	Limit        int                               `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset       int                               `query:"offset" default:"0" minimum:"0"`
}

type TournamentUserUpdateRoleBody struct {
	Role tournamentuser.TournamentUserRole `json:"role" enum:"referee,admin" doc:"New role for this member"`
}

type TournamentUserUpdateRoleInput struct {
	TournamentID string `path:"id" format:"uuid" doc:"Tournament ID"`
	UserID       string `path:"user_id" format:"uuid" doc:"User ID"`
	Body         TournamentUserUpdateRoleBody
}

type TournamentUserRemoveInput struct {
	TournamentID string `path:"id" format:"uuid" doc:"Tournament ID"`
	UserID       string `path:"user_id" format:"uuid" doc:"User ID"`
}

type TournamentUserOutput struct {
	Body TournamentUserResponse
}

type TournamentUserListBody struct {
	Data   []TournamentMemberResponse `json:"data"`
	Total  int64                      `json:"total" doc:"Members of this tournament matching the filters"`
	Limit  int                        `json:"limit"`
	Offset int                        `json:"offset"`
}

type TournamentUserListOutput struct {
	Body TournamentUserListBody
}
