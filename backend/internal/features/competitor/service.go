package competitor

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"slices"
	"strings"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/event"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

type TournamentLookup interface {
	GetTournamentByID(ctx context.Context, id uuid.UUID) (*tournament.Tournament, error)
}

type EventLookup interface {
	GetEventByID(ctx context.Context, id uuid.UUID) (*event.Event, error)
}

// AthleteLinker resolves a member number to the athlete it identifies, creating the athlete if needed.
type AthleteLinker interface {
	UpsertAthleteByMemberNumber(ctx context.Context, memberNumber string) (uuid.UUID, error)
}

const (
	CompetitorDefaultPageSize = 20
	CompetitorMinPageSize     = 1
	CompetitorMaxPageSize     = 100
	CompetitorMaxIDs          = 100
)

type CompetitorService interface {
	CreateCompetitor(ctx context.Context, input *CompetitorCreateInput) (*CompetitorOutput, error)
	GetCompetitorByID(ctx context.Context, input *CompetitorIDInput) (*CompetitorOutput, error)
	ListCompetitors(ctx context.Context, input *CompetitorListInput) (*CompetitorListOutput, error)
	UpdateCompetitorByID(ctx context.Context, input *CompetitorUpdateInput) (*CompetitorOutput, error)
	DeleteCompetitor(ctx context.Context, input *CompetitorIDInput) (*struct{}, error)
	CheckInCompetitors(ctx context.Context, input *CompetitorCheckInBatchInput) (*CompetitorIDBatchOutput, error)
	DeleteCompetitors(ctx context.Context, input *CompetitorDeleteBatchInput) (*CompetitorIDBatchOutput, error)
	CreateCompetitors(ctx context.Context, input *CompetitorCreateBatchInput) (*CompetitorCreateBatchOutput, error)
	ListTeamsByTournament(ctx context.Context, input *TeamListInput) (*TeamListOutput, error)
	ListClubs(ctx context.Context, input *ClubListInput) (*TeamListOutput, error)
}

type competitorService struct {
	repo        CompetitorRepository
	events      EventLookup
	tournaments TournamentLookup
	memberships tournamentuser.MembershipLookup
	visibility  tournamentuser.VisibilityLookup
	athletes    AthleteLinker
}

func NewCompetitorService(
	repo CompetitorRepository,
	events EventLookup,
	tournaments TournamentLookup,
	memberships tournamentuser.MembershipLookup,
	visibility tournamentuser.VisibilityLookup,
	athletes AthleteLinker,
) CompetitorService {
	return &competitorService{
		repo: repo, events: events, tournaments: tournaments, memberships: memberships, visibility: visibility, athletes: athletes,
	}
}

func (s *competitorService) CreateCompetitor(
	ctx context.Context,
	input *CompetitorCreateInput,
) (*CompetitorOutput, error) {
	competitor, err := competitorFromCreate(input.Body)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	owningEvent, err := s.events.GetEventByID(ctx, competitor.EventID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get event: %w", err))
	}
	if err := tournamentuser.RequireRole(
		ctx, s.memberships, owningEvent.TournamentID, tournamentuser.TournamentUserRoleAdmin,
	); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create competitor: %w", err))
	}
	competitor.TournamentID = owningEvent.TournamentID
	if callerID, ok := session.UserIDFrom(ctx); ok {
		competitor.UserID = &callerID
	}
	if err := s.repo.CreateCompetitor(ctx, competitor); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create competitor: %w", err))
	}
	if competitor.MemberNumber != nil {
		competitor.AthleteID = s.linkAthlete(ctx, competitor.ID, *competitor.MemberNumber)
	}
	return &CompetitorOutput{Body: newCompetitorResponse(*competitor, memberNumberVisible(ctx))}, nil
}

// linkAthlete is best-effort: a failure is logged and never fails the request.
// Competitor reads are public, so member numbers go only to signed-in callers;
// otherwise anyone could page through the list and collect them with names.
func memberNumberVisible(ctx context.Context) bool {
	_, ok := session.UserIDFrom(ctx)
	return ok
}

func (s *competitorService) linkAthlete(ctx context.Context, competitorID uuid.UUID, memberNumber string) *uuid.UUID {
	if memberNumber == "" {
		return nil
	}
	athleteID, err := s.athletes.UpsertAthleteByMemberNumber(ctx, memberNumber)
	if err != nil {
		slog.ErrorContext(ctx, "upsert athlete", "competitor_id", competitorID, "err", err)
		return nil
	}
	if err := s.repo.SetCompetitorAthlete(ctx, competitorID, memberNumber, athleteID); err != nil {
		slog.ErrorContext(ctx, "set competitor athlete", "competitor_id", competitorID, "err", err)
		return nil
	}
	return &athleteID
}

func competitorFromCreate(body CompetitorCreateBody) (*Competitor, error) {
	eventID, err := utils.ParseUUID(body.EventID, "event id")
	if err != nil {
		return nil, err
	}

	firstName := strings.TrimSpace(body.FirstName)
	if firstName == "" {
		return nil, errs.Public("first name must not be blank", errs.ErrInvalidInput)
	}
	lastName := strings.TrimSpace(body.LastName)
	if lastName == "" {
		return nil, errs.Public("last name must not be blank", errs.ErrInvalidInput)
	}

	gender := Gender(body.Gender)
	if !gender.IsValid() {
		return nil, errs.Public("gender must be either F, M, or O", errs.ErrInvalidInput)
	}
	birthdate, err := parseBirthdate(body.Birthdate)
	if err != nil {
		return nil, err
	}
	division := strings.TrimSpace(body.Division)
	if division == "" {
		return nil, errs.Public("division must not be blank", errs.ErrInvalidInput)
	}

	memberNumber, err := parseMemberNumber(body.MemberNumber)
	if err != nil {
		return nil, err
	}

	rating := RatingU
	if body.Rating != "" {
		rating, err = parseRating(body.Rating)
		if err != nil {
			return nil, err
		}
	}
	if err := validateRatingYear(body.RatingYear); err != nil {
		return nil, err
	}

	return &Competitor{
		EventID:       eventID,
		FirstName:     firstName,
		LastName:      lastName,
		Gender:        gender,
		Birthdate:     birthdate,
		Division:      division,
		Rating:        rating,
		RatingYear:    body.RatingYear,
		PrimaryClub:   optionalText(body.PrimaryClub),
		SecondaryClub: optionalText(body.SecondaryClub),
		MemberNumber:  optionalText(memberNumber),
		Team:          strings.TrimSpace(body.Team),
	}, nil
}

func (s *competitorService) GetCompetitorByID(
	ctx context.Context,
	input *CompetitorIDInput,
) (*CompetitorOutput, error) {
	id, err := utils.ParseUUID(input.ID, "competitor id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	competitor, err := s.repo.GetCompetitorByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get competitor: %w", err))
	}
	if err := tournamentuser.RequireVisible(ctx, s.visibility, competitor.TournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("get competitor: %w", err))
	}

	return &CompetitorOutput{Body: newCompetitorResponse(*competitor, memberNumberVisible(ctx))}, nil
}

func (s *competitorService) UpdateCompetitorByID(
	ctx context.Context,
	input *CompetitorUpdateInput,
) (*CompetitorOutput, error) {
	id, err := utils.ParseUUID(input.ID, "competitor id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	stored, err := s.repo.GetCompetitorByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get competitor: %w", err))
	}
	if err := s.requireTournamentAdmin(ctx, stored); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update competitor: %w", err))
	}
	update, err := competitorUpdateFrom(input.Body)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if err := s.repo.UpdateCompetitorByID(ctx, id, *update); err != nil {
		return nil, errs.HumaError(fmt.Errorf("update competitor: %w", err))
	}
	if update.MemberNumber != nil {
		s.linkAthlete(ctx, id, *update.MemberNumber)
	}

	competitor, err := s.repo.GetCompetitorByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get updated competitor: %w", err))
	}
	return &CompetitorOutput{Body: newCompetitorResponse(*competitor, memberNumberVisible(ctx))}, nil
}

func competitorUpdateFrom(body CompetitorUpdateBody) (*CompetitorUpdate, error) {
	var update CompetitorUpdate
	if body.FirstName != nil {
		firstName := strings.TrimSpace(*body.FirstName)
		if firstName == "" {
			return nil, errs.Public("first name must not be blank", errs.ErrInvalidInput)
		}
		update.FirstName = &firstName
	}
	if body.LastName != nil {
		lastName := strings.TrimSpace(*body.LastName)
		if lastName == "" {
			return nil, errs.Public("last name must not be blank", errs.ErrInvalidInput)
		}
		update.LastName = &lastName
	}
	if body.Gender != nil {
		gender := Gender(*body.Gender)
		if !gender.IsValid() {
			return nil, errs.Public("gender must be either F, M, or O", errs.ErrInvalidInput)
		}
		update.Gender = &gender
	}
	if body.Birthdate != nil {
		birthdate, err := parseBirthdate(*body.Birthdate)
		if err != nil {
			return nil, err
		}
		update.Birthdate = &birthdate
	}
	if body.Division != nil {
		division := strings.TrimSpace(*body.Division)
		if division == "" {
			return nil, errs.Public("division must not be blank", errs.ErrInvalidInput)
		}
		update.Division = &division
	}
	if body.Rating != nil {
		rating, err := parseRating(*body.Rating)
		if err != nil {
			return nil, err
		}
		update.Rating = &rating
	}
	if body.RatingYear != nil {
		if err := validateRatingYear(body.RatingYear); err != nil {
			return nil, err
		}
		update.RatingYear = body.RatingYear
	}
	// For these, an empty string is allowed: it clears the value.
	update.PrimaryClub = trimmed(body.PrimaryClub)
	update.SecondaryClub = trimmed(body.SecondaryClub)
	update.Team = trimmed(body.Team)
	if body.MemberNumber != nil {
		number, err := parseMemberNumber(*body.MemberNumber)
		if err != nil {
			return nil, err
		}
		update.MemberNumber = &number
	}
	if body.CheckedIn != nil {
		checkedInAt := time.Time{}
		if *body.CheckedIn {
			checkedInAt = time.Now().UTC()
		}
		update.CheckedInAt = &checkedInAt
	}

	if update == (CompetitorUpdate{}) {
		return nil, errs.Public("provide at least one field to update", errs.ErrInvalidInput)
	}
	return &update, nil
}

func (s *competitorService) ListCompetitors(
	ctx context.Context,
	input *CompetitorListInput,
) (*CompetitorListOutput, error) {
	limit, offset := page(input.Limit, input.Offset)

	filter := CompetitorListFilter{
		Term:   strings.TrimSpace(input.Query),
		Limit:  limit,
		Offset: offset,
	}
	if input.EventID != "" {
		eventID, err := utils.ParseUUID(input.EventID, "event id")
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.EventID = &eventID
	}
	if input.TournamentID != "" {
		tournamentID, err := utils.ParseUUID(input.TournamentID, "tournament_id")
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.TournamentID = &tournamentID
	}
	if input.Rating != "" {
		rating, err := parseRating(input.Rating)
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.Rating = &rating
	}
	if input.Gender != "" {
		gender, err := parseGender(input.Gender)
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.Gender = &gender
	}
	if input.Birthdate != "" {
		birthdate, err := parseBirthdate(input.Birthdate)
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.Birthdate = &birthdate
	}
	if division := strings.TrimSpace(input.Division); division != "" {
		filter.Division = &division
	}
	if input.CheckedIn != "" {
		checkedIn := input.CheckedIn == "true"
		filter.CheckedIn = &checkedIn
	}
	if team := strings.TrimSpace(input.Team); team != "" {
		filter.Team = &team
		filter.ExactTeam = input.ExactTeam
	}
	if input.Weapon != "" {
		weapon, err := parseWeapon(input.Weapon)
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.Weapon = &weapon
	}
	if input.AgeCategory != "" {
		ageCategory, err := parseAgeCategory(input.AgeCategory)
		if err != nil {
			return nil, errs.HumaError(err)
		}
		filter.AgeCategory = &ageCategory
	}
	ids, err := utils.ParseUUIDList(input.IDs, "ids")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if len(ids) > CompetitorMaxIDs {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("ids must not contain more than %d values", CompetitorMaxIDs), errs.ErrInvalidInput))
	}
	filter.IDs = ids

	competitors, total, checkedIn, err := s.repo.ListCompetitors(ctx, filter)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list competitors: %w", err))
	}

	showMemberNumber := memberNumberVisible(ctx)
	data := make([]CompetitorResponse, 0, len(competitors))
	for _, competitor := range competitors {
		data = append(data, newCompetitorResponse(competitor, showMemberNumber))
	}
	return &CompetitorListOutput{Body: CompetitorListBody{
		Data:      data,
		Total:     total,
		CheckedIn: checkedIn,
		Limit:     limit,
		Offset:    offset,
	}}, nil
}

func (s *competitorService) DeleteCompetitor(
	ctx context.Context,
	input *CompetitorIDInput,
) (*struct{}, error) {
	id, err := utils.ParseUUID(input.ID, "competitor id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	stored, err := s.repo.GetCompetitorByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get competitor: %w", err))
	}
	if err := s.requireTournamentAdmin(ctx, stored); err != nil {
		return nil, errs.HumaError(fmt.Errorf("delete competitor: %w", err))
	}
	if err := s.repo.DeleteCompetitor(ctx, id); err != nil {
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(fmt.Errorf("delete competitor: %w",
				errs.Public("a competitor who has fenced a bout cannot be deleted", err)))
		}
		return nil, errs.HumaError(fmt.Errorf("delete competitor: %w", err))
	}
	return nil, nil
}

// requireTournamentAdmin requires the caller to be an admin of the competitor's tournament.
func (s *competitorService) requireTournamentAdmin(ctx context.Context, stored *Competitor) error {
	return tournamentuser.RequireAdmin(ctx, s.memberships, stored.TournamentID)
}

func (s *competitorService) ListTeamsByTournament(
	ctx context.Context,
	input *TeamListInput,
) (*TeamListOutput, error) {
	tournamentID, err := utils.ParseUUID(input.TournamentID, "tournament id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if err := tournamentuser.RequireVisible(ctx, s.visibility, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("get tournament: %w", err))
	}
	if _, err := s.tournaments.GetTournamentByID(ctx, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("get tournament: %w", err))
	}

	limit, offset := page(input.Limit, input.Offset)

	teams, total, err := s.repo.ListCompetitorTeams(ctx, CompetitorTeamListFilter{
		Term:         strings.TrimSpace(input.Query),
		TournamentID: &tournamentID,
		Limit:        limit,
		Offset:       offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list teams: %w", err))
	}

	data := make([]TeamResponse, 0, len(teams))
	for _, team := range teams {
		data = append(data, TeamResponse{Name: team.Team, CompetitorCount: team.Count})
	}
	return &TeamListOutput{Body: TeamListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func (s *competitorService) ListClubs(
	ctx context.Context,
	input *ClubListInput,
) (*TeamListOutput, error) {
	limit, offset := page(input.Limit, input.Offset)

	clubs, total, err := s.repo.ListCompetitorClubs(ctx, CompetitorClubListFilter{
		Term:   strings.TrimSpace(input.Query),
		Limit:  limit,
		Offset: offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list clubs: %w", err))
	}

	data := make([]TeamResponse, 0, len(clubs))
	for _, club := range clubs {
		data = append(data, TeamResponse{Name: club.Team, CompetitorCount: club.Count})
	}
	return &TeamListOutput{Body: TeamListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func page(limit, offset int) (int, int) {
	if limit <= 0 {
		limit = CompetitorDefaultPageSize
	}

	return utils.Clamp(limit, CompetitorMinPageSize, CompetitorMaxPageSize), max(offset, 0)
}

// Logs an unexpected item error, since the client only sees a generic message for it.
func batchItemFailureMessage(ctx context.Context, err error) string {
	if errs.StatusFor(err) == http.StatusInternalServerError {
		slog.ErrorContext(ctx, "batch competitor item", "err", err)
	}
	return errs.ClientMessage(err)
}

// Requested ids outside the tournament come back as failures, not errors.
func (s *competitorService) splitBatchIDs(
	ctx context.Context,
	tournamentID uuid.UUID,
	rawIDs []string,
) ([]uuid.UUID, []CompetitorIDFailure, error) {
	requested := make([]uuid.UUID, 0, len(rawIDs))
	for _, raw := range rawIDs {
		id, err := utils.ParseUUID(raw, "competitor id")
		if err != nil {
			return nil, nil, err
		}
		requested = append(requested, id)
	}

	found, err := s.repo.ListCompetitorIDsInTournament(ctx, tournamentID, requested)
	if err != nil {
		return nil, nil, fmt.Errorf("list competitors in tournament: %w", err)
	}

	foundInOrder := make([]uuid.UUID, 0, len(found))
	failed := make([]CompetitorIDFailure, 0)
	for _, id := range requested {
		if slices.Contains(found, id) {
			foundInOrder = append(foundInOrder, id)
			continue
		}
		failed = append(failed, CompetitorIDFailure{ID: id.String(), Message: "competitor not found"})
	}
	return foundInOrder, failed, nil
}

func (s *competitorService) CheckInCompetitors(
	ctx context.Context,
	input *CompetitorCheckInBatchInput,
) (*CompetitorIDBatchOutput, error) {
	tournamentID, err := utils.ParseUUID(input.Body.TournamentID, "tournamentId")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if err := tournamentuser.RequireAdmin(ctx, s.memberships, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("check in competitors: %w", err))
	}
	found, failed, err := s.splitBatchIDs(ctx, tournamentID, input.Body.IDs)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	succeeded := make([]string, 0, len(found))
	if len(found) == 0 {
		return &CompetitorIDBatchOutput{Body: CompetitorIDBatchResult{Succeeded: succeeded, Failed: failed}}, nil
	}
	checkedInAt := time.Time{}
	if input.Body.CheckedIn {
		checkedInAt = time.Now().UTC()
	}
	if err := s.repo.SetCompetitorsCheckedInAt(ctx, found, checkedInAt); err != nil {
		return nil, errs.HumaError(err)
	}
	for _, id := range found {
		succeeded = append(succeeded, id.String())
	}
	return &CompetitorIDBatchOutput{Body: CompetitorIDBatchResult{Succeeded: succeeded, Failed: failed}}, nil
}

func (s *competitorService) DeleteCompetitors(
	ctx context.Context,
	input *CompetitorDeleteBatchInput,
) (*CompetitorIDBatchOutput, error) {
	tournamentID, err := utils.ParseUUID(input.Body.TournamentID, "tournamentId")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if err := tournamentuser.RequireAdmin(ctx, s.memberships, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("delete competitors: %w", err))
	}
	found, failed, err := s.splitBatchIDs(ctx, tournamentID, input.Body.IDs)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	succeeded := make([]string, 0, len(found))
	for _, id := range found {
		err := s.repo.DeleteCompetitor(ctx, id)
		if err == nil {
			succeeded = append(succeeded, id.String())
			continue
		}
		failed = append(failed, CompetitorIDFailure{ID: id.String(), Message: batchDeleteFailureMessage(ctx, err)})
	}
	return &CompetitorIDBatchOutput{Body: CompetitorIDBatchResult{Succeeded: succeeded, Failed: failed}}, nil
}

func batchDeleteFailureMessage(ctx context.Context, err error) string {
	switch {
	case errors.Is(err, errs.ErrConflict):
		return "a competitor who has fenced a bout cannot be deleted"
	case errors.Is(err, errs.ErrNotFound):
		return "competitor not found"
	default:
		return batchItemFailureMessage(ctx, err)
	}
}

func (s *competitorService) CreateCompetitors(
	ctx context.Context,
	input *CompetitorCreateBatchInput,
) (*CompetitorCreateBatchOutput, error) {
	tournamentID, err := utils.ParseUUID(input.Body.TournamentID, "tournamentId")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if err := tournamentuser.RequireAdmin(ctx, s.memberships, tournamentID); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create competitors: %w", err))
	}

	showMemberNumber := memberNumberVisible(ctx)
	eventInTournament := make(map[uuid.UUID]bool)
	created := make([]CompetitorResponse, 0, len(input.Body.Competitors))
	failed := make([]CompetitorIndexFailure, 0)
	for index, body := range input.Body.Competitors {
		competitor, err := s.createBatchItem(ctx, tournamentID, body, eventInTournament)
		if err != nil {
			failed = append(failed, CompetitorIndexFailure{Index: index, Message: batchItemFailureMessage(ctx, err)})
			continue
		}
		created = append(created, newCompetitorResponse(*competitor, showMemberNumber))
	}
	return &CompetitorCreateBatchOutput{Body: CompetitorCreateBatchResult{Created: created, Failed: failed}}, nil
}

func (s *competitorService) createBatchItem(
	ctx context.Context,
	tournamentID uuid.UUID,
	body CompetitorCreateBody,
	eventInTournament map[uuid.UUID]bool,
) (*Competitor, error) {
	competitor, err := competitorFromCreate(body)
	if err != nil {
		return nil, err
	}

	inTournament, cached := eventInTournament[competitor.EventID]
	if !cached {
		owningEvent, err := s.events.GetEventByID(ctx, competitor.EventID)
		if err != nil && !errors.Is(err, errs.ErrNotFound) {
			return nil, fmt.Errorf("get event: %w", err)
		}
		inTournament = err == nil && owningEvent.TournamentID == tournamentID
		eventInTournament[competitor.EventID] = inTournament
	}
	if !inTournament {
		return nil, errs.Public("event not found", errs.ErrNotFound)
	}

	competitor.TournamentID = tournamentID
	if callerID, ok := session.UserIDFrom(ctx); ok {
		competitor.UserID = &callerID
	}
	if err := s.repo.CreateCompetitor(ctx, competitor); err != nil {
		return nil, err
	}
	if competitor.MemberNumber != nil {
		competitor.AthleteID = s.linkAthlete(ctx, competitor.ID, *competitor.MemberNumber)
	}
	return competitor, nil
}
