package tournament

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math"
	"math/big"
	"strconv"
	"strings"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	TournamentMinPageSize     = 1
	TournamentDefaultPageSize = 20
	TournamentMaxPageSize     = 100

	TournamentDefaultRadiusMi = 100.0

	TournamentMaxCountryPageSize = 250

	TournamentCodeLength      = 6
	tournamentCodeAlphabet    = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
	tournamentCodeMaxAttempts = 5
)

type TournamentService interface {
	// Tournament Endpoints
	CreateTournament(ctx context.Context, input *TournamentCreateInput) (*TournamentOutput, error)
	GetTournamentByID(ctx context.Context, input *TournamentIDInput) (*TournamentOutput, error)
	GetCallerTournamentRole(ctx context.Context, input *TournamentIDInput) (*TournamentRoleOutput, error)
	GetTournamentByCode(ctx context.Context, input *TournamentCodeInput) (*TournamentCodeOutput, error)
	ListTournaments(ctx context.Context, input *TournamentListInput) (*TournamentListOutput, error)
	ListTournamentCountries(ctx context.Context, input *TournamentCountryListInput) (*TournamentCountryListOutput, error)
	UpdateTournamentByID(ctx context.Context, input *TournamentUpdateInput) (*TournamentOutput, error)
	StartTournament(ctx context.Context, input *TournamentIDInput) (*TournamentOutput, error)
	CompleteTournament(ctx context.Context, input *TournamentIDInput) (*TournamentOutput, error)

	// tournamentuser.TournamentUser Endpoints
	AddTournamentUser(ctx context.Context, input *TournamentUserAddInput) (*TournamentUserOutput, error)
	ListUsersByTournament(ctx context.Context, input *TournamentUserListInput) (*TournamentUserListOutput, error)
	UpdateTournamentUserRole(ctx context.Context, input *TournamentUserUpdateRoleInput) (*TournamentUserOutput, error)
	RemoveTournamentUser(ctx context.Context, input *TournamentUserRemoveInput) (*struct{}, error)
}

type tournamentService struct {
	repo           TournamentRepository
	membershipRepo tournamentuser.TournamentUserRepository
	secureCookies  bool
}

func NewTournamentService(
	repo TournamentRepository,
	membershipRepo tournamentuser.TournamentUserRepository,
	secureCookies bool,
) TournamentService {
	return &tournamentService{
		repo:           repo,
		membershipRepo: membershipRepo,
		secureCookies:  secureCookies,
	}
}

func NormalizeTournamentCode(code string) string {
	return strings.ToUpper(strings.TrimSpace(code))
}

func (s *tournamentService) CreateTournament(
	ctx context.Context,
	input *TournamentCreateInput,
) (*TournamentOutput, error) {
	name := strings.TrimSpace(input.Body.Name)
	if name == "" {
		return nil, errs.HumaError(errs.Public("name must not be blank", errs.ErrInvalidInput))
	}

	authority := input.Body.SanctioningAuthority
	if authority != nil && *authority == "" {
		authority = nil
	}
	if authority != nil && !authority.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown sanctioning_authority %q", *authority), errs.ErrInvalidInput))
	}

	visibility := input.Body.Visibility
	if visibility == "" {
		visibility = TournamentVisibilityPrivate
	}
	if !visibility.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown visibility %q", visibility), errs.ErrInvalidInput))
	}

	createdBy, ok := session.UserIDFrom(ctx)
	if !ok {
		return nil, errs.HumaError(errs.Public("sign in to create a tournament", errs.ErrForbidden))
	}

	tournament := &Tournament{
		Name:                 name,
		Visibility:           visibility,
		Status:               TournamentStatusPending,
		CreatedBy:            createdBy,
		StartTime:            input.Body.StartTime,
		Venue:                optionalText(strings.TrimSpace(input.Body.Venue)),
		SanctioningAuthority: authority,
		// tournament_users is the only record of who administers a tournament,
		// so the creator's admin row goes in with the tournament. The transaction
		// is gorm's: tournamentRepository.CreateTournament's one Create call
		// inserts both rows and rolls both back on failure.
		Memberships: []tournamentuser.TournamentUser{
			{UserID: createdBy, Role: tournamentuser.TournamentUserRoleAdmin},
		},
	}
	if location := input.Body.Location; location != nil {
		tournament.Latitude = &location.Latitude
		tournament.Longitude = &location.Longitude
		tournament.City = optionalText(strings.TrimSpace(location.City))
		tournament.StateCode = optionalText(strings.TrimSpace(location.StateCode))
		tournament.Country = optionalText(strings.ToUpper(strings.TrimSpace(location.CountryCode)))
	}
	if err := s.createWithGeneratedCode(ctx, tournament); err != nil {
		return nil, errs.HumaError(err)
	}

	return &TournamentOutput{Body: NewTournamentResponse(*tournament)}, nil
}

func (s *tournamentService) createWithGeneratedCode(ctx context.Context, tournament *Tournament) error {
	for range tournamentCodeMaxAttempts {
		code, err := GenerateTournamentCode()
		if err != nil {
			return fmt.Errorf("generate tournament code: %w", err)
		}
		tournament.Code = code

		err = s.repo.CreateTournament(ctx, tournament)
		if err == nil {
			return nil
		}
		if !errors.Is(err, errs.ErrDuplicate) {
			return fmt.Errorf("create tournament: %w", err)
		}
	}

	return fmt.Errorf("create tournament: exhausted %d code attempts", tournamentCodeMaxAttempts)
}

func GenerateTournamentCode() (string, error) {
	limit := big.NewInt(int64(len(tournamentCodeAlphabet)))

	code := make([]byte, TournamentCodeLength)
	for i := range code {
		n, err := rand.Int(rand.Reader, limit)
		if err != nil {
			return "", fmt.Errorf("read random index: %w", err)
		}
		code[i] = tournamentCodeAlphabet[n.Int64()]
	}

	return string(code), nil
}

func (s *tournamentService) GetTournamentByID(
	ctx context.Context,
	input *TournamentIDInput,
) (*TournamentOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	tournament, err := s.repo.GetVisibleTournamentByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get tournament: %w", err))
	}

	return &TournamentOutput{Body: NewTournamentResponse(*tournament)}, nil
}

func (s *tournamentService) GetCallerTournamentRole(
	ctx context.Context,
	input *TournamentIDInput,
) (*TournamentRoleOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	// A public read: someone signed out simply holds no role here.
	caller, ok := session.UserIDFrom(ctx)
	if !ok {
		return &TournamentRoleOutput{}, nil
	}

	membership, err := s.membershipRepo.GetTournamentUser(ctx, id, caller)
	if errors.Is(err, errs.ErrNotFound) {
		return &TournamentRoleOutput{}, nil
	}
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get caller tournament role: %w", err))
	}

	return &TournamentRoleOutput{Body: TournamentRoleResponse{Role: &membership.Role}}, nil
}

func (s *tournamentService) GetTournamentByCode(
	ctx context.Context,
	input *TournamentCodeInput,
) (*TournamentCodeOutput, error) {
	code := NormalizeTournamentCode(input.Code)
	if code == "" {
		return nil, errs.HumaError(errs.Public("code must not be blank", errs.ErrInvalidInput))
	}

	tournament, err := s.repo.GetTournamentByCode(ctx, code)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get tournament by code: %w", err))
	}

	out := &TournamentCodeOutput{Body: NewTournamentResponse(*tournament)}
	if tournament.Visibility == TournamentVisibilityPrivate {
		out.SetCookie = session.UnlockCookies(ctx, tournament.Code, time.Now(), s.secureCookies)
	}

	return out, nil
}

func (s *tournamentService) ListTournaments(
	ctx context.Context,
	input *TournamentListInput,
) (*TournamentListOutput, error) {
	if input.Status != "" && !input.Status.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown status %q", input.Status), errs.ErrInvalidInput))
	}
	if !input.StartFrom.IsZero() && !input.StartTo.IsZero() && !input.StartTo.After(input.StartFrom) {
		return nil, errs.HumaError(errs.Public("start_to must be after start_from", errs.ErrInvalidInput))
	}
	term := strings.TrimSpace(input.Query)
	limit, offset := page(input.Limit, input.Offset)

	caller, signedIn := session.UserIDFrom(ctx)
	if input.Mine && !signedIn {
		return nil, errs.HumaError(errs.Public("sign in to see your tournaments", errs.ErrForbidden))
	}
	var associatedUserID uuid.UUID
	if input.Mine {
		associatedUserID = caller
	}

	near, err := nearFilterFrom(input)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	tournaments, total, err := s.repo.ListTournaments(ctx, TournamentListFilter{
		Status:           input.Status,
		Term:             term,
		StartFrom:        input.StartFrom,
		StartTo:          input.StartTo,
		Visibility:       input.Visibility,
		Club:             strings.TrimSpace(input.Club),
		Country:          input.Country,
		StateCode:        strings.ToUpper(strings.TrimSpace(input.State)),
		Near:             near,
		AssociatedUserID: associatedUserID,
		Limit:            limit,
		Offset:           offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list tournaments: %w", err))
	}

	roles := map[uuid.UUID]tournamentuser.TournamentUserRole{}
	if signedIn {
		ids := make([]uuid.UUID, 0, len(tournaments))
		for _, listed := range tournaments {
			ids = append(ids, listed.ID)
		}
		roles, err = s.membershipRepo.ListRolesByUser(ctx, caller, ids)
		if err != nil {
			return nil, errs.HumaError(fmt.Errorf("list caller roles: %w", err))
		}
	}

	data := make([]TournamentResponse, 0, len(tournaments))
	for _, listed := range tournaments {
		response := NewTournamentResponse(listed)
		if role, ok := roles[listed.ID]; ok {
			response.Role = &role
		}
		data = append(data, response)
	}

	return &TournamentListOutput{Body: TournamentListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func (s *tournamentService) ListTournamentCountries(
	ctx context.Context,
	input *TournamentCountryListInput,
) (*TournamentCountryListOutput, error) {
	limit := utils.Clamp(input.Limit, 1, TournamentMaxCountryPageSize)
	offset := max(input.Offset, 0)

	countries, total, err := s.repo.ListTournamentCountries(ctx, TournamentCountryFilter{
		Visibility: input.Visibility,
		Limit:      limit,
		Offset:     offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list tournament countries: %w", err))
	}

	data := make([]TournamentCountryResponse, 0, len(countries))
	for _, country := range countries {
		data = append(data, TournamentCountryResponse(country))
	}

	return &TournamentCountryListOutput{Body: TournamentCountryListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func optionalText(value string) *string {
	if value == "" {
		return nil
	}
	return &value
}

func (s *tournamentService) UpdateTournamentByID(
	ctx context.Context,
	input *TournamentUpdateInput,
) (*TournamentOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	update, err := tournamentUpdateFrom(input.Body)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := tournamentuser.RequireRole(ctx, s.membershipRepo, id, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update tournament: %w", err))
	}

	err = s.repo.UpdateTournamentByID(ctx, id, update)

	return s.afterUpdate(ctx, id, err, "tournament has ended and can no longer be edited")
}

func tournamentUpdateFrom(body TournamentUpdateBody) (TournamentUpdate, error) {
	var update TournamentUpdate

	if body.Name != nil {
		name := strings.TrimSpace(*body.Name)
		if name == "" {
			return update, errs.Public("name must not be blank", errs.ErrInvalidInput)
		}
		update.Name = &name
	}

	if body.Visibility != nil {
		if !body.Visibility.IsValid() {
			return update, errs.Public(
				fmt.Sprintf("unknown visibility %q", *body.Visibility), errs.ErrInvalidInput)
		}
		update.Visibility = body.Visibility
	}

	update.StartTime = body.StartTime

	if body.Venue != nil {
		venue := strings.TrimSpace(*body.Venue)
		update.Venue = &venue
	}

	if body.Location.Present {
		if body.Location.Value == nil {
			update.ClearLocation = true
		} else {
			city := optionalText(strings.TrimSpace(body.Location.Value.City))
			stateCode := optionalText(strings.TrimSpace(body.Location.Value.StateCode))
			countryCode := optionalText(strings.ToUpper(strings.TrimSpace(body.Location.Value.CountryCode)))
			update.Location = &LocationUpdate{
				Latitude:  body.Location.Value.Latitude,
				Longitude: body.Location.Value.Longitude,
				City:      city,
				StateCode: stateCode,
				Country:   countryCode,
			}
		}
	}

	if body.SanctioningAuthority != nil {
		if *body.SanctioningAuthority != "" && !body.SanctioningAuthority.IsValid() {
			return update, errs.Public(
				fmt.Sprintf("unknown sanctioning_authority %q", *body.SanctioningAuthority), errs.ErrInvalidInput)
		}
		update.SanctioningAuthority = body.SanctioningAuthority
	}

	if update.Name == nil && update.Visibility == nil && update.StartTime == nil &&
		update.Venue == nil && update.Location == nil && !update.ClearLocation &&
		update.SanctioningAuthority == nil {
		return update, errs.Public("provide at least one field to update", errs.ErrInvalidInput)
	}

	return update, nil
}

func nearFilterFrom(input *TournamentListInput) (*NearFilter, error) {
	raw := strings.TrimSpace(input.Near)
	if raw == "" {
		return nil, nil
	}

	latitude, longitude, err := parseLatLon(raw)
	if err != nil {
		return nil, err
	}

	radius := input.RadiusMi
	if math.IsNaN(radius) || math.IsInf(radius, 0) {
		return nil, errs.Public("radius_mi must be a finite number", errs.ErrInvalidInput)
	}
	if radius <= 0 {
		radius = TournamentDefaultRadiusMi
	}

	minLat, maxLat, minLon, maxLon := BoundingBox(latitude, longitude, radius)

	return &NearFilter{
		Latitude:  latitude,
		Longitude: longitude,
		RadiusMi:  radius,
		MinLat:    minLat,
		MaxLat:    maxLat,
		MinLon:    minLon,
		MaxLon:    maxLon,
	}, nil
}

func parseLatLon(raw string) (float64, float64, error) {
	malformed := errs.Public(`near must be "latitude,longitude"`, errs.ErrInvalidInput)

	latitude, longitude, found := strings.Cut(raw, ",")
	if !found {
		return 0, 0, malformed
	}

	// strconv.ParseFloat accepts "NaN"/"Inf", and every ordinary comparison against
	// NaN is false, so the range checks alone would let those through.
	parsedLat, err := strconv.ParseFloat(strings.TrimSpace(latitude), 64)
	if err != nil || math.IsNaN(parsedLat) || parsedLat < -90 || parsedLat > 90 {
		return 0, 0, errs.Public("near latitude must be between -90 and 90", errs.ErrInvalidInput)
	}

	parsedLon, err := strconv.ParseFloat(strings.TrimSpace(longitude), 64)
	if err != nil || math.IsNaN(parsedLon) || parsedLon < -180 || parsedLon > 180 {
		return 0, 0, errs.Public("near longitude must be between -180 and 180", errs.ErrInvalidInput)
	}

	return parsedLat, parsedLon, nil
}

func (s *tournamentService) StartTournament(
	ctx context.Context,
	input *TournamentIDInput,
) (*TournamentOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := tournamentuser.RequireRole(ctx, s.membershipRepo, id, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("start tournament: %w", err))
	}

	startedAt := time.Now().UTC()

	err = s.repo.WithLockedTournament(ctx, id, func(repo TournamentRepository, locked LockedTournament) error {
		if locked.Status != TournamentStatusPending {
			return errs.Public("only a pending tournament can be started", errs.ErrConflict)
		}
		if locked.EventCount == 0 {
			return errs.Public("a tournament needs at least one event before it can start", errs.ErrConflict)
		}
		if locked.EventsWithoutPools > 0 {
			return errs.Public("every event needs at least one pool before the tournament can start", errs.ErrConflict)
		}

		return repo.TransitionTournamentByID(ctx, id, TournamentTransition{
			To:        TournamentStatusActive,
			StartedAt: &startedAt,
			From:      []TournamentStatus{TournamentStatusPending},
		})
	})

	return s.afterUpdate(ctx, id, err, "only a pending tournament can be started")
}

func (s *tournamentService) CompleteTournament(
	ctx context.Context,
	input *TournamentIDInput,
) (*TournamentOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := tournamentuser.RequireRole(ctx, s.membershipRepo, id, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("complete tournament: %w", err))
	}

	completedAt := time.Now().UTC()

	err = s.repo.TransitionTournamentByID(ctx, id, TournamentTransition{
		To:          TournamentStatusEnded,
		CompletedAt: &completedAt,
		From:        []TournamentStatus{TournamentStatusActive},
	})

	return s.afterUpdate(ctx, id, err, "only an active tournament can be completed")
}

func (s *tournamentService) afterUpdate(
	ctx context.Context,
	id uuid.UUID,
	err error,
	conflictMessage string,
) (*TournamentOutput, error) {
	if err != nil {
		// A conflict that already carries its own public message must not be overwritten.
		if errors.Is(err, errs.ErrConflict) && errs.ClientMessage(err) == errs.ErrConflict.Error() {
			return nil, errs.HumaError(fmt.Errorf("update tournament: %w",
				errs.Public(conflictMessage, err)))
		}

		return nil, errs.HumaError(fmt.Errorf("update tournament: %w", err))
	}

	tournament, err := s.repo.GetTournamentByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get updated tournament: %w", err))
	}

	return &TournamentOutput{Body: NewTournamentResponse(*tournament)}, nil
}

func (s *tournamentService) AddTournamentUser(
	ctx context.Context,
	input *TournamentUserAddInput,
) (*TournamentUserOutput, error) {
	tournamentID, userID, err := parseMembershipIDs(input.TournamentID, input.Body.UserID)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := tournamentuser.RequireRole(ctx, s.membershipRepo, tournamentID, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("add tournament user: %w", err))
	}

	if !input.Body.Role.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown role %q", input.Body.Role), errs.ErrInvalidInput))
	}

	membership := &tournamentuser.TournamentUser{
		TournamentID: tournamentID,
		UserID:       userID,
		Role:         input.Body.Role,
	}
	if err := s.membershipRepo.CreateTournamentUser(ctx, membership); err != nil {
		if errors.Is(err, errs.ErrDuplicate) {
			err = errs.Public(s.duplicateMemberMessage(ctx, tournamentID, userID), err)
		}
		return nil, errs.HumaError(fmt.Errorf("add tournament user: %w", err))
	}

	return &TournamentUserOutput{Body: newTournamentUserResponse(*membership)}, nil
}

// A person holds one role per tournament, so a duplicate add says which role
// they already have rather than just that they're on the staff.
func (s *tournamentService) duplicateMemberMessage(ctx context.Context, tournamentID, userID uuid.UUID) string {
	existing, err := s.membershipRepo.GetTournamentUser(ctx, tournamentID, userID)
	if err != nil {
		return "This user is already on the tournament's staff"
	}
	if existing.Role == tournamentuser.TournamentUserRoleAdmin {
		return "This user is already an admin of this tournament, and each person holds one role " +
			"per tournament. An admin can still referee a pool they're assigned to."
	}
	return "This user is already a referee in this tournament"
}

func (s *tournamentService) ListUsersByTournament(
	ctx context.Context,
	input *TournamentUserListInput,
) (*TournamentUserListOutput, error) {
	tournamentID, err := utils.ParseUUID(input.TournamentID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if err := tournamentuser.RequireVisible(ctx, s.membershipRepo, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("list tournament users: %w", err))
	}

	limit, offset := page(input.Limit, input.Offset)

	// Anyone can list a tournament's staff, but only its admins see or search their emails.
	isAdmin, err := tournamentuser.HasRole(ctx, s.membershipRepo, tournamentID, tournamentuser.TournamentUserRoleAdmin)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("check caller role: %w", err))
	}
	filter, err := memberFilter(input, isAdmin, limit, offset)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	members, total, err := s.membershipRepo.ListMembersByTournament(ctx, tournamentID, filter)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list users in tournament: %w", err))
	}

	data := make([]TournamentMemberResponse, 0, len(members))
	for _, member := range members {
		data = append(data, newTournamentMemberResponse(member, isAdmin))
	}

	return &TournamentUserListOutput{Body: TournamentUserListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func (s *tournamentService) UpdateTournamentUserRole(
	ctx context.Context,
	input *TournamentUserUpdateRoleInput,
) (*TournamentUserOutput, error) {
	tournamentID, userID, err := parseMembershipIDs(input.TournamentID, input.UserID)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := tournamentuser.RequireRole(ctx, s.membershipRepo, tournamentID, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update tournament user role: %w", err))
	}

	if !input.Body.Role.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown role %q", input.Body.Role), errs.ErrInvalidInput))
	}

	if input.Body.Role != tournamentuser.TournamentUserRoleAdmin {
		if err := s.keepCreatorAdmin(ctx, tournamentID, userID); err != nil {
			return nil, errs.HumaError(fmt.Errorf("update tournament user role: %w", err))
		}
	}

	if err := s.membershipRepo.UpdateTournamentUserRole(ctx, tournamentID, userID, input.Body.Role); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update tournament user role: %w", err))
	}

	membership, err := s.membershipRepo.GetTournamentUser(ctx, tournamentID, userID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get updated tournament user: %w", err))
	}

	return &TournamentUserOutput{Body: newTournamentUserResponse(*membership)}, nil
}

func (s *tournamentService) RemoveTournamentUser(
	ctx context.Context,
	input *TournamentUserRemoveInput,
) (*struct{}, error) {
	tournamentID, userID, err := parseMembershipIDs(input.TournamentID, input.UserID)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := tournamentuser.RequireRole(ctx, s.membershipRepo, tournamentID, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("remove tournament user: %w", err))
	}

	if err := s.keepCreatorAdmin(ctx, tournamentID, userID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("remove tournament user: %w", err))
	}

	if err := s.membershipRepo.DeleteTournamentUser(ctx, tournamentID, userID); err != nil {
		if errors.Is(err, errs.ErrConflict) {
			err = errs.Public("this referee is running a pool or bout; reassign it before removing them", err)
		}
		return nil, errs.HumaError(fmt.Errorf("remove tournament user: %w", err))
	}

	return nil, nil
}

// keepCreatorAdmin refuses to demote or remove the tournament's creator. Every
// tournament's creator is made an admin on create, so this also means a
// tournament can never be left without an admin.
func (s *tournamentService) keepCreatorAdmin(ctx context.Context, tournamentID, userID uuid.UUID) error {
	tournament, err := s.repo.GetTournamentByID(ctx, tournamentID)
	if err != nil {
		return fmt.Errorf("get tournament: %w", err)
	}
	if tournament.CreatedBy == userID {
		return errs.Public("the tournament's creator must stay an admin", errs.ErrConflict)
	}

	return nil
}

// The repository filter for a members list. Only admins may filter by email.
func memberFilter(
	input *TournamentUserListInput,
	isAdmin bool,
	limit, offset int,
) (tournamentuser.TournamentUserFilter, error) {
	email := strings.TrimSpace(input.Email)
	if email != "" && !isAdmin {
		return tournamentuser.TournamentUserFilter{}, errs.Public(
			"filtering by email requires the admin role in the tournament", errs.ErrForbidden)
	}
	poolID, err := utils.ParseOptionalUUID(input.Pool, "pool")
	if err != nil {
		return tournamentuser.TournamentUserFilter{}, err
	}
	eventID, err := utils.ParseOptionalUUID(input.Event, "event")
	if err != nil {
		return tournamentuser.TournamentUserFilter{}, err
	}
	boutID, err := utils.ParseOptionalUUID(input.Bout, "bout")
	if err != nil {
		return tournamentuser.TournamentUserFilter{}, err
	}

	return tournamentuser.TournamentUserFilter{
		Role:    input.Role,
		Term:    strings.TrimSpace(input.Query),
		Email:   email,
		PoolID:  poolID,
		EventID: eventID,
		BoutID:  boutID,
		Status:  input.Status,
		Limit:   limit,
		Offset:  offset,
	}, nil
}

func parseMembershipIDs(rawTournamentID, rawUserID string) (uuid.UUID, uuid.UUID, error) {
	tournamentID, err := utils.ParseUUID(rawTournamentID, "id")
	if err != nil {
		return uuid.Nil, uuid.Nil, err
	}

	userID, err := utils.ParseUUID(rawUserID, "user_id")
	if err != nil {
		return uuid.Nil, uuid.Nil, err
	}

	return tournamentID, userID, nil
}

func page(limit, offset int) (int, int) {
	if limit <= 0 {
		limit = TournamentDefaultPageSize
	}

	return utils.Clamp(limit, TournamentMinPageSize, TournamentMaxPageSize), max(offset, 0)
}
