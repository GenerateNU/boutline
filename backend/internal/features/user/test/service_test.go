package test

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"testing"

	"boutline/internal/features/tournament"
	"boutline/internal/features/user"
	"boutline/internal/session"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"golang.org/x/crypto/bcrypt"
)

func seeded(email, firstName, lastName string) user.User {
	return user.User{ID: uuid.New(), Email: email, FirstName: firstName, LastName: lastName}
}

// The service returns Huma errors now that Huma registers it directly, so a
// failure is asserted by the status and detail a client would receive.
func apiError(t *testing.T, err error) (int, string) {
	t.Helper()

	var model *huma.ErrorModel
	require.ErrorAs(t, err, &model)

	return model.Status, model.Detail
}

func createInput(email, firstName, lastName string) *user.UserSignupInput {
	return createInputWithPassword(email, "hunter22", firstName, lastName)
}

func createInputWithPassword(email, password, firstName, lastName string) *user.UserSignupInput {
	return &user.UserSignupInput{
		Body: user.UserSignupBody{Email: email, Password: password, FirstName: firstName, LastName: lastName},
	}
}

const weakPasswordDetail = "password must be at least 8 characters and include a letter and a number"

func TestSignup(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name          string
		seed          []user.User
		input         *user.UserSignupInput
		wantEmail     string
		wantFirstName string
		wantCode      int
		wantDetail    string
	}{
		{
			name:          "trims the name fields",
			input:         createInput("new@example.com", "  Ada  ", "  Lovelace  "),
			wantEmail:     "new@example.com",
			wantFirstName: "Ada",
		},
		{
			name:       "rejects a first name that is only whitespace",
			input:      createInput("new@example.com", "   ", "Lovelace"),
			wantCode:   http.StatusBadRequest,
			wantDetail: "first name must not be blank",
		},
		{
			name:       "rejects a last name that is only whitespace",
			input:      createInput("new@example.com", "Ada", "   "),
			wantCode:   http.StatusBadRequest,
			wantDetail: "last name must not be blank",
		},
		{
			// Huma's format:"email" rejects this over HTTP; the check still has
			// to exist for a caller that does not come through a request.
			name:       "rejects a malformed email",
			input:      createInput("not-an-email", "Ada", "Lovelace"),
			wantCode:   http.StatusBadRequest,
			wantDetail: "email must be a valid address",
		},
		{
			name:       "reports a duplicate email",
			seed:       []user.User{seeded("taken@example.com", "Grace", "Hopper")},
			input:      createInput("taken@example.com", "Ada", "Lovelace"),
			wantCode:   http.StatusConflict,
			wantDetail: `a user with email "taken@example.com" already exists`,
		},
		{
			// Huma's maxLength:"72" rejects this over HTTP; the check still has
			// to exist for a caller that does not come through a request.
			name:       "rejects a password over bcrypt's 72 byte limit",
			input:      createInputWithPassword("new@example.com", strings.Repeat("a1", 37), "Ada", "Lovelace"),
			wantCode:   http.StatusBadRequest,
			wantDetail: "password must be at most 72 bytes",
		},
		{
			name:          "accepts a password of exactly 8 characters with a letter and a number",
			input:         createInputWithPassword("new@example.com", "abcdefg1", "Ada", "Lovelace"),
			wantEmail:     "new@example.com",
			wantFirstName: "Ada",
		},
		{
			// Counted in characters, so eight multi-byte letters plus a digit pass.
			name:          "counts password length in characters, not bytes",
			input:         createInputWithPassword("new@example.com", "éééééé1é", "Ada", "Lovelace"),
			wantEmail:     "new@example.com",
			wantFirstName: "Ada",
		},
		{
			name:       "rejects a password under 8 characters",
			input:      createInputWithPassword("new@example.com", "abcde12", "Ada", "Lovelace"),
			wantCode:   http.StatusBadRequest,
			wantDetail: weakPasswordDetail,
		},
		{
			name:       "rejects a password with no number",
			input:      createInputWithPassword("new@example.com", "abcdefgh", "Ada", "Lovelace"),
			wantCode:   http.StatusBadRequest,
			wantDetail: weakPasswordDetail,
		},
		{
			name:       "rejects a password with no letter",
			input:      createInputWithPassword("new@example.com", "12345678!", "Ada", "Lovelace"),
			wantCode:   http.StatusBadRequest,
			wantDetail: weakPasswordDetail,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(tt.seed...)
			out, err := user.NewUserService(repo, newTestTokens()).Signup(t.Context(), tt.input)

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Nil(t, out)
				assert.Len(t, repo.Users, len(tt.seed))
				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantEmail, out.Body.User.Email)
			assert.Equal(t, tt.wantFirstName, out.Body.User.FirstName)
			assert.Len(t, repo.Users, len(tt.seed)+1)

			id, err := uuid.Parse(out.Body.User.ID)
			require.NoError(t, err)
			tokenID, err := newTestTokens().ParseToken(out.Body.Token)
			require.NoError(t, err)
			assert.Equal(t, id, tokenID)
			stored := repo.Users[id]
			assert.NotEqual(t, tt.input.Body.Password, stored.Password)
			assert.NoError(t, bcrypt.CompareHashAndPassword([]byte(stored.Password), []byte(tt.input.Body.Password)))
		})
	}
}

func TestLogin(t *testing.T) {
	t.Parallel()

	hash, err := bcrypt.GenerateFromPassword([]byte("hunter2"), bcrypt.MinCost)
	require.NoError(t, err)
	stored := seeded("ada@example.com", "Ada", "Lovelace")
	stored.Password = string(hash)

	tests := []struct {
		name       string
		email      string
		password   string
		repoErr    error
		wantCode   int
		wantDetail string
	}{
		{name: "issues a token for the right password", email: "ada@example.com", password: "hunter2"},
		{name: "matches the email case-insensitively", email: "ADA@Example.com", password: "hunter2"},
		{
			name: "rejects a wrong password", email: "ada@example.com", password: "nope",
			wantCode: http.StatusUnauthorized, wantDetail: "email or password is incorrect",
		},
		{
			name: "rejects an unknown email the same way", email: "nobody@example.com", password: "hunter2",
			wantCode: http.StatusUnauthorized, wantDetail: "email or password is incorrect",
		},
		{
			name: "rejects a malformed email the same way", email: "not-an-email", password: "hunter2",
			wantCode: http.StatusUnauthorized, wantDetail: "email or password is incorrect",
		},
		{
			name: "hides a repository failure", email: "ada@example.com", password: "hunter2",
			repoErr: errors.New("connection reset"), wantCode: http.StatusInternalServerError, wantDetail: "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(stored)
			repo.Err = tt.repoErr
			out, err := user.NewUserService(repo, newTestTokens()).Login(t.Context(), &user.UserLoginInput{
				Body: user.UserLoginBody{Email: tt.email, Password: tt.password},
			})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Nil(t, out)
				return
			}

			require.NoError(t, err)
			assert.Equal(t, stored.ID.String(), out.Body.User.ID)
			tokenID, err := newTestTokens().ParseToken(out.Body.Token)
			require.NoError(t, err)
			assert.Equal(t, stored.ID, tokenID)
		})
	}
}

func TestGetUserByID(t *testing.T) {
	t.Parallel()

	stored := seeded("stored@example.com", "Stored", "User")
	service := user.NewUserService(NewFakeUserRepository(stored), newTestTokens())

	t.Run("returns the stored user", func(t *testing.T) {
		t.Parallel()

		out, err := service.GetUserByID(t.Context(), &user.UserIDInput{ID: stored.ID.String()})

		require.NoError(t, err)
		assert.Equal(t, stored.ID.String(), out.Body.ID)
		assert.Equal(t, stored.Email, out.Body.Email)
	})

	t.Run("reports an unknown id as not found", func(t *testing.T) {
		t.Parallel()

		_, err := service.GetUserByID(t.Context(), &user.UserIDInput{ID: uuid.New().String()})

		code, detail := apiError(t, err)
		assert.Equal(t, http.StatusNotFound, code)
		assert.Equal(t, "not found", detail)
	})

	t.Run("rejects an id that is not a uuid", func(t *testing.T) {
		t.Parallel()

		// Huma's format:"uuid" catches this first over HTTP, with a 422.
		_, err := service.GetUserByID(t.Context(), &user.UserIDInput{ID: "not-a-uuid"})

		code, _ := apiError(t, err)
		assert.Equal(t, http.StatusBadRequest, code)
	})
}

func TestListUsers(t *testing.T) {
	t.Parallel()

	seed := []user.User{
		seeded("a@example.com", "A", "Person"),
		seeded("b@example.com", "B", "Person"),
		seeded("c@example.com", "C", "Person"),
	}

	tests := []struct {
		name       string
		input      *user.UserListInput
		wantEmails []string
		wantTotal  int64
		wantLimit  int
		wantOffset int
	}{
		{
			name:       "defaults to the first page",
			input:      &user.UserListInput{},
			wantEmails: []string{"a@example.com", "b@example.com", "c@example.com"},
			wantTotal:  3,
			wantLimit:  user.UserDefaultPageSize,
		},
		{
			name:       "applies limit and offset",
			input:      &user.UserListInput{Limit: 2, Offset: 1},
			wantEmails: []string{"b@example.com", "c@example.com"},
			wantTotal:  3,
			wantLimit:  2,
			wantOffset: 1,
		},
		{
			name:       "clamps a limit above the maximum",
			input:      &user.UserListInput{Limit: user.UserMaxPageSize + 50},
			wantEmails: []string{"a@example.com", "b@example.com", "c@example.com"},
			wantTotal:  3,
			wantLimit:  user.UserMaxPageSize,
		},
		{
			name:       "treats a negative offset as the first page",
			input:      &user.UserListInput{Offset: -5},
			wantEmails: []string{"a@example.com", "b@example.com", "c@example.com"},
			wantTotal:  3,
			wantLimit:  user.UserDefaultPageSize,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := user.NewUserService(NewFakeUserRepository(seed...), newTestTokens()).ListUsers(t.Context(), tt.input)

			require.NoError(t, err)
			assert.Equal(t, tt.wantTotal, out.Body.Total)
			assert.Equal(t, tt.wantLimit, out.Body.Limit)
			assert.Equal(t, tt.wantOffset, out.Body.Offset)

			emails := make([]string, 0, len(out.Body.Data))
			for _, listed := range out.Body.Data {
				emails = append(emails, listed.Email)
			}
			assert.Equal(t, tt.wantEmails, emails)
		})
	}
}

func updateInput(id string, firstName, lastName *string) *user.UserUpdateInput {
	return &user.UserUpdateInput{
		ID:   id,
		Body: user.UserUpdateBody{FirstName: firstName, LastName: lastName},
	}
}

// callerCtx has no session when caller is the zero UUID.
func callerCtx(t *testing.T, caller uuid.UUID) context.Context {
	t.Helper()

	if caller == uuid.Nil {
		return t.Context()
	}

	return session.WithUserID(t.Context(), caller)
}

func ptr[T any](v T) *T { return &v }

func TestUpdateUserByID(t *testing.T) {
	t.Parallel()

	stored := seeded("before@example.com", "Before", "Name")
	missingID := uuid.New()

	tests := []struct {
		name          string
		seed          []user.User
		caller        uuid.UUID
		input         *user.UserUpdateInput
		wantEmail     string
		wantFirstName string
		wantCode      int
		wantDetail    string
	}{
		{
			name:          "renames without touching the email",
			seed:          []user.User{stored},
			caller:        stored.ID,
			input:         updateInput(stored.ID.String(), ptr("After"), nil),
			wantEmail:     "before@example.com",
			wantFirstName: "After",
		},
		{
			name:       "refuses a patch that would change nothing",
			seed:       []user.User{stored},
			caller:     stored.ID,
			input:      updateInput(stored.ID.String(), nil, nil),
			wantCode:   http.StatusBadRequest,
			wantDetail: "provide at least one field to update",
		},
		{
			name:       "rejects a first name that is only whitespace",
			seed:       []user.User{stored},
			caller:     stored.ID,
			input:      updateInput(stored.ID.String(), ptr("   "), nil),
			wantCode:   http.StatusBadRequest,
			wantDetail: "first name must not be blank",
		},
		{
			name:     "reports the caller's own missing id as not found",
			caller:   missingID,
			input:    updateInput(missingID.String(), ptr("After"), nil),
			wantCode: http.StatusNotFound,
		},
		{
			name:       "refuses another user's id",
			seed:       []user.User{stored},
			caller:     uuid.New(),
			input:      updateInput(stored.ID.String(), ptr("After"), nil),
			wantCode:   http.StatusForbidden,
			wantDetail: "you can only access your own account",
		},
		{
			name:       "refuses a caller with no session",
			seed:       []user.User{stored},
			input:      updateInput(stored.ID.String(), ptr("After"), nil),
			wantCode:   http.StatusForbidden,
			wantDetail: "you can only access your own account",
		},
		{
			name:     "rejects an id that is not a uuid",
			seed:     []user.User{stored},
			caller:   stored.ID,
			input:    updateInput("not-a-uuid", ptr("After"), nil),
			wantCode: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(tt.seed...)
			out, err := user.NewUserService(repo, newTestTokens()).UpdateUserByID(callerCtx(t, tt.caller), tt.input)

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
				assert.Nil(t, out)
				return
			}

			require.NoError(t, err)
			assert.Equal(t, tt.wantEmail, out.Body.Email)
			assert.Equal(t, tt.wantFirstName, out.Body.FirstName)

			// The response is a read of what is stored, not an echo of the patch.
			assert.Equal(t, tt.wantEmail, repo.Users[stored.ID].Email)
			assert.Equal(t, tt.wantFirstName, repo.Users[stored.ID].FirstName)
		})
	}
}

func TestListUsersWithQuery(t *testing.T) {
	t.Parallel()

	seed := []user.User{
		seeded("ada@example.com", "Ada", "Lovelace"),
		seeded("grace@example.com", "Grace", "Hopper"),
		seeded("xyz.ref@example.com", "Bo", "Li"),
	}

	tests := []struct {
		name       string
		input      *user.UserListInput
		wantEmails []string
		wantTotal  int64
		wantLimit  int
		wantOffset int
	}{
		{
			name:       "matches an email prefix that is not in the name",
			input:      &user.UserListInput{Query: "xyz.r"},
			wantEmails: []string{"xyz.ref@example.com"},
			wantTotal:  1,
			wantLimit:  user.UserDefaultPageSize,
		},
		{
			name:       "an uppercase term matches an email prefix",
			input:      &user.UserListInput{Query: "XYZ.REF@"},
			wantEmails: []string{"xyz.ref@example.com"},
			wantTotal:  1,
			wantLimit:  user.UserDefaultPageSize,
		},
		{
			name:       "a term matching neither name nor email gives an empty page",
			input:      &user.UserListInput{Query: "zzzz"},
			wantEmails: []string{},
			wantTotal:  0,
			wantLimit:  user.UserDefaultPageSize,
		},
		{
			name:       "matches on first and last name",
			input:      &user.UserListInput{Query: "lovelace"},
			wantEmails: []string{"ada@example.com"},
			wantTotal:  1,
			wantLimit:  user.UserDefaultPageSize,
		},
		{
			name:       "a blank term matches every user",
			input:      &user.UserListInput{Query: "   "},
			wantEmails: []string{"ada@example.com", "grace@example.com", "xyz.ref@example.com"},
			wantTotal:  3,
			wantLimit:  user.UserDefaultPageSize,
		},
		{
			name:       "applies limit and offset",
			input:      &user.UserListInput{Query: "e", Limit: 1, Offset: 1},
			wantEmails: []string{"grace@example.com"},
			wantTotal:  2,
			wantLimit:  1,
			wantOffset: 1,
		},
		{
			name:       "clamps a limit above the maximum",
			input:      &user.UserListInput{Query: "e", Limit: user.UserMaxPageSize + 50},
			wantEmails: []string{"ada@example.com", "grace@example.com"},
			wantTotal:  2,
			wantLimit:  user.UserMaxPageSize,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			out, err := user.NewUserService(NewFakeUserRepository(seed...), newTestTokens()).ListUsers(t.Context(), tt.input)
			require.NoError(t, err)
			assert.Equal(t, tt.wantTotal, out.Body.Total)
			assert.Equal(t, tt.wantLimit, out.Body.Limit)
			assert.Equal(t, tt.wantOffset, out.Body.Offset)

			emails := make([]string, 0, len(out.Body.Data))
			for _, listed := range out.Body.Data {
				emails = append(emails, listed.Email)
			}
			assert.Equal(t, tt.wantEmails, emails)
		})
	}
}

func TestDeleteUser(t *testing.T) {
	t.Parallel()

	stored := seeded("doomed@example.com", "Doomed", "User")
	missingID := uuid.New()

	tests := []struct {
		name       string
		id         string
		caller     uuid.UUID
		referenced bool
		repoErr    error
		wantStatus int // zero means the delete succeeds
		wantDetail string
		wantKept   bool
	}{
		{name: "removes the stored user", id: stored.ID.String(), caller: stored.ID},
		{
			name:       "reports the caller's own missing id as not found",
			id:         missingID.String(),
			caller:     missingID,
			wantStatus: http.StatusNotFound,
			wantDetail: "not found",
			wantKept:   true,
		},
		{
			name:       "refuses another user's id",
			id:         stored.ID.String(),
			caller:     uuid.New(),
			wantStatus: http.StatusForbidden,
			wantDetail: "you can only access your own account",
			wantKept:   true,
		},
		{
			name:       "refuses a caller with no session",
			id:         stored.ID.String(),
			wantStatus: http.StatusForbidden,
			wantDetail: "you can only access your own account",
			wantKept:   true,
		},
		{
			name:       "rejects an id that is not a uuid",
			id:         "not-a-uuid",
			caller:     stored.ID,
			wantStatus: http.StatusBadRequest,
			wantKept:   true,
		},
		{
			name:       "refuses a user a tournament or bout still points at",
			id:         stored.ID.String(),
			caller:     stored.ID,
			referenced: true,
			wantStatus: http.StatusConflict,
			wantDetail: "a user who created a tournament, referees a bout, or created or revoked a score cannot be deleted",
			wantKept:   true,
		},
		{
			name:       "hides a repository failure behind a generic error",
			id:         stored.ID.String(),
			caller:     stored.ID,
			repoErr:    errors.New("connection refused"),
			wantStatus: http.StatusInternalServerError,
			wantDetail: "internal server error",
			wantKept:   true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(stored)
			repo.Referenced = map[uuid.UUID]bool{stored.ID: tt.referenced}
			repo.Err = tt.repoErr

			_, err := user.NewUserService(repo, newTestTokens()).DeleteUser(callerCtx(t, tt.caller), &user.UserIDInput{ID: tt.id})

			if tt.wantStatus == 0 {
				require.NoError(t, err)
			} else {
				status, detail := apiError(t, err)
				assert.Equal(t, tt.wantStatus, status)
				if tt.wantDetail != "" {
					assert.Equal(t, tt.wantDetail, detail)
				}
			}

			_, kept := repo.Users[stored.ID]
			assert.Equal(t, tt.wantKept, kept)
		})
	}
}

// A repository failure is nobody's fault but ours, so it becomes a 500 with a
// generic message rather than leaking the driver error.
func TestRepositoryFailureIsNotAClientError(t *testing.T) {
	t.Parallel()

	repo := NewFakeUserRepository()
	repo.Err = errors.New("connection refused")

	_, err := user.NewUserService(repo, newTestTokens()).ListUsers(t.Context(), &user.UserListInput{})

	code, detail := apiError(t, err)
	assert.Equal(t, http.StatusInternalServerError, code)
	assert.Equal(t, "internal server error", detail)
}

func TestListTournamentsByUser(t *testing.T) {
	t.Parallel()

	userID := uuid.New()
	joined := tournament.Tournament{ID: uuid.New(), Name: "a joined", Status: tournament.TournamentStatusPending}
	alsoJoined := tournament.Tournament{ID: uuid.New(), Name: "b joined", Status: tournament.TournamentStatusActive}

	newService := func() user.UserService {
		repo := NewFakeUserRepository()
		repo.Joined[userID] = []tournament.Tournament{joined, alsoJoined}

		return user.NewUserService(repo, newTestTokens())
	}

	t.Run("returns only the tournaments the user belongs to", func(t *testing.T) {
		t.Parallel()

		out, err := newService().ListTournamentsByUser(callerCtx(t, userID),
			&user.UserTournamentsInput{ID: userID.String()})

		require.NoError(t, err)
		require.Len(t, out.Body.Data, 2)
		assert.Equal(t, int64(2), out.Body.Total)
		assert.Equal(t, "a joined", out.Body.Data[0].Name)
		assert.Equal(t, "b joined", out.Body.Data[1].Name)
	})

	t.Run("returns nothing for a user with no memberships", func(t *testing.T) {
		t.Parallel()

		lonely := uuid.New()
		out, err := newService().ListTournamentsByUser(callerCtx(t, lonely),
			&user.UserTournamentsInput{ID: lonely.String()})

		require.NoError(t, err)
		assert.Empty(t, out.Body.Data)
		assert.Equal(t, int64(0), out.Body.Total)
	})

	t.Run("pages the result", func(t *testing.T) {
		t.Parallel()

		out, err := newService().ListTournamentsByUser(callerCtx(t, userID),
			&user.UserTournamentsInput{ID: userID.String(), Limit: 1, Offset: 1})

		require.NoError(t, err)
		require.Len(t, out.Body.Data, 1)
		assert.Equal(t, "b joined", out.Body.Data[0].Name)
		assert.Equal(t, int64(2), out.Body.Total)
	})

	t.Run("rejects a user id that is not a uuid", func(t *testing.T) {
		t.Parallel()

		_, err := newService().ListTournamentsByUser(callerCtx(t, userID),
			&user.UserTournamentsInput{ID: "not-a-uuid"})

		status, detail := apiError(t, err)
		assert.Equal(t, http.StatusBadRequest, status)
		assert.Equal(t, "id must be a valid uuid", detail)
	})

	t.Run("refuses another user's id and a missing session", func(t *testing.T) {
		t.Parallel()

		for _, caller := range []uuid.UUID{uuid.New(), uuid.Nil} {
			_, err := newService().ListTournamentsByUser(callerCtx(t, caller),
				&user.UserTournamentsInput{ID: userID.String()})

			status, detail := apiError(t, err)
			assert.Equal(t, http.StatusForbidden, status)
			assert.Equal(t, "you can only access your own account", detail)
		}
	})
}

func TestGetCurrentUser(t *testing.T) {
	t.Parallel()

	stored := seeded("alex@example.com", "Alex", "Morgan")

	tests := []struct {
		name       string
		ctx        func(t *testing.T) context.Context
		repoErr    error
		wantCode   int
		wantDetail string
	}{
		{
			name: "an existing caller gets their own user",
			ctx:  func(t *testing.T) context.Context { return session.WithUserID(t.Context(), stored.ID) },
		},
		{
			name:       "a deleted caller is unauthorized",
			ctx:        func(t *testing.T) context.Context { return session.WithUserID(t.Context(), uuid.New()) },
			wantCode:   http.StatusUnauthorized,
			wantDetail: "unauthorized",
		},
		{
			name:       "no caller on the context is unauthorized",
			ctx:        func(t *testing.T) context.Context { return t.Context() },
			wantCode:   http.StatusUnauthorized,
			wantDetail: "unauthorized",
		},
		{
			name:       "a repository failure is a 500, never a 401",
			ctx:        func(t *testing.T) context.Context { return session.WithUserID(t.Context(), stored.ID) },
			repoErr:    errors.New("connection refused"),
			wantCode:   http.StatusInternalServerError,
			wantDetail: "internal server error",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			repo := NewFakeUserRepository(stored)
			repo.Err = tt.repoErr

			out, err := user.NewUserService(repo, newTestTokens()).GetCurrentUser(tt.ctx(t), &struct{}{})

			if tt.wantCode != 0 {
				code, detail := apiError(t, err)
				assert.Equal(t, tt.wantCode, code)
				assert.Equal(t, tt.wantDetail, detail)
				assert.Nil(t, out)
				return
			}

			require.NoError(t, err)
			assert.Equal(t, stored.ID.String(), out.Body.ID)
			assert.Equal(t, "alex@example.com", out.Body.Email)
			assert.Equal(t, "Alex", out.Body.FirstName)
			assert.Equal(t, "Morgan", out.Body.LastName)
		})
	}
}
