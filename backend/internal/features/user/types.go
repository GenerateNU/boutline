package user

import (
	"time"

	"boutline/internal/features/tournament"
)

type UserResponse struct {
	ID        string    `json:"id" format:"uuid"`
	Email     string    `json:"email"`
	FirstName string    `json:"firstName"`
	LastName  string    `json:"lastName"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func newUserResponse(user User) UserResponse {
	return UserResponse{
		ID:        user.ID.String(),
		Email:     user.Email,
		FirstName: user.FirstName,
		LastName:  user.LastName,
		CreatedAt: user.CreatedAt,
		UpdatedAt: user.UpdatedAt,
	}
}

type UserIDInput struct {
	ID string `path:"id" format:"uuid" doc:"User ID"`
}

type UserOutput struct {
	Body UserResponse
}

type UserSignupBody struct {
	Email string `json:"email" format:"email" minLength:"1" maxLength:"120" doc:"User email"`
	// Password max length is 72 because that's what bcrypt accepts. The letter
	// and number rule is checked in the service.
	Password  string `json:"password" format:"password" minLength:"8" maxLength:"72" doc:"User password: at least 8 characters, with a letter and a number"`
	FirstName string `json:"firstName" minLength:"1" maxLength:"120" doc:"User first name"`
	LastName  string `json:"lastName" minLength:"1" maxLength:"120" doc:"User last name"`
}

type UserSignupInput struct {
	Body UserSignupBody
}

type UserLoginBody struct {
	Email    string `json:"email" format:"email" minLength:"1" maxLength:"120" doc:"User email"`
	Password string `json:"password" format:"password" minLength:"1" maxLength:"72" doc:"User password"`
}

type UserLoginInput struct {
	Body UserLoginBody
}

type UserAuthResponse struct {
	Token string       `json:"token" doc:"Bearer token for the Authorization header"`
	User  UserResponse `json:"user"`
}

type UserAuthOutput struct {
	Body UserAuthResponse
}

// TODO: user auth (password omitted for now... do we even want to allow password updates?)
type UserUpdateBody struct {
	FirstName *string `json:"firstName,omitempty" minLength:"1" maxLength:"120" doc:"User first name"`
	LastName  *string `json:"lastName,omitempty" minLength:"1" maxLength:"120" doc:"User last name"`
}

type UserUpdateInput struct {
	ID   string `path:"id" format:"uuid" doc:"User ID"`
	Body UserUpdateBody
}

type UserListInput struct {
	Query  string `query:"q" maxLength:"120" doc:"Fuzzy match against the full name, or a prefix of the email; omit to return every user"`
	Limit  int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset int    `query:"offset" default:"0" minimum:"0"`
}

type UserListBody struct {
	Data   []UserResponse `json:"data"`
	Total  int64          `json:"total" doc:"Rows matching the filter, ignoring the page"`
	Limit  int            `json:"limit"`
	Offset int            `json:"offset"`
}

type UserListOutput struct {
	Body UserListBody
}

type UserTournamentsInput struct {
	ID     string `path:"id" format:"uuid" doc:"User ID"`
	Limit  int    `query:"limit" default:"20" minimum:"1" maximum:"100"`
	Offset int    `query:"offset" default:"0" minimum:"0"`
}

type UserTournamentsBody struct {
	Data   []tournament.TournamentResponse `json:"data"`
	Total  int64                           `json:"total" doc:"Tournaments this user belongs to"`
	Limit  int                             `json:"limit"`
	Offset int                             `json:"offset"`
}

type UserTournamentsOutput struct {
	Body UserTournamentsBody
}
