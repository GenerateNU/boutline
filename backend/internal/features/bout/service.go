package bout

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/directelimination"
	"boutline/internal/features/tournament"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/session"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	BoutMinPageSize     = 1
	BoutDefaultPageSize = 20
	BoutMaxPageSize     = 100
	BoutMaxIDs          = 100
)

// TournamentLookup is the slice of tournament.TournamentRepository the bout
// service needs; tournament.TournamentRepository satisfies it.
type TournamentLookup interface {
	GetTournamentByID(ctx context.Context, id uuid.UUID) (*tournament.Tournament, error)
}

// PoolLookup is the slice of pool.PoolRepository the bout service needs;
// pool.PoolRepository satisfies it.
type PoolLookup interface {
	GetPoolTournamentID(ctx context.Context, id uuid.UUID) (uuid.UUID, error)
}

type BoutService interface {
	CreateBout(ctx context.Context, input *BoutCreateInput) (*BoutOutput, error)
	GetBoutByID(ctx context.Context, input *BoutIDInput) (*BoutOutput, error)
	ListBouts(ctx context.Context, input *BoutListInput) (*BoutListOutput, error)
	UpdateBoutByID(ctx context.Context, input *BoutUpdateInput) (*BoutOutput, error)
	ClaimBout(ctx context.Context, input *BoutIDInput) (*BoutOutput, error)
	StartBout(ctx context.Context, input *BoutIDInput) (*BoutOutput, error)
	EndBout(ctx context.Context, input *BoutIDInput) (*BoutOutput, error)
	SaveBoutClock(ctx context.Context, input *BoutClockInput) (*BoutOutput, error)
	SetRefereeMode(ctx context.Context, input *BoutRefereeModeInput) (*BoutOutput, error)
	DeleteBoutByID(ctx context.Context, input *BoutIDInput) (*struct{}, error)
	ListCompetitorBouts(ctx context.Context, input *CompetitorBoutsInput) (*CompetitorBoutsOutput, error)
	MoveReferee(ctx context.Context, input *RefereeMoveInput) (*struct{}, error)
}

type boutService struct {
	repo        BoutRepository
	tournaments TournamentLookup
	pools       PoolLookup
	memberships tournamentuser.MembershipLookup
}

func NewBoutService(
	repo BoutRepository,
	tournaments TournamentLookup,
	pools PoolLookup,
	memberships tournamentuser.MembershipLookup,
) BoutService {
	return &boutService{repo: repo, tournaments: tournaments, pools: pools, memberships: memberships}
}

func (s *boutService) CreateBout(ctx context.Context, input *BoutCreateInput) (*BoutOutput, error) {
	tournamentID, err := utils.ParseUUID(input.Body.TournamentID, "tournament_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	refereeID, err := parseOptionalUUID(input.Body.RefereeID, "referee_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	poolID, err := parseOptionalUUID(input.Body.PoolID, "pool_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	competitor1ID, err := utils.ParseUUID(input.Body.Competitor1ID, "competitor_1_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	competitor2ID, err := utils.ParseUUID(input.Body.Competitor2ID, "competitor_2_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if err := validateBoutFields(
		competitor1ID, competitor2ID,
		input.Body.PointsToWin, input.Body.TimeLimitSeconds, input.Body.GroupNumber,
	); err != nil {
		return nil, errs.HumaError(err)
	}

	tourney, err := s.tournaments.GetTournamentByID(ctx, tournamentID)
	if err != nil {
		if errors.Is(err, errs.ErrNotFound) {
			return nil, errs.HumaError(errs.Public(
				"tournament_id must reference an existing tournament", errs.ErrInvalidInput))
		}
		return nil, errs.HumaError(fmt.Errorf("get tournament: %w", err))
	}
	if tourney.Status != tournament.TournamentStatusActive {
		return nil, errs.HumaError(errs.Public(
			"bouts can only be created in an active tournament", errs.ErrConflict))
	}
	if err := tournamentuser.RequireRole(ctx, s.memberships, tournamentID, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create bout: %w", err))
	}
	if err := s.validatePool(ctx, poolID, tournamentID); err != nil {
		return nil, errs.HumaError(err)
	}

	bout := &Bout{
		TournamentID:     tournamentID,
		Location:         input.Body.Location,
		StartTime:        input.Body.StartTime,
		RefereeID:        refereeID,
		PoolID:           poolID,
		TimeLimitSeconds: input.Body.TimeLimitSeconds,
		PointsToWin:      input.Body.PointsToWin,
		GroupNumber:      input.Body.GroupNumber,
		Status:           BoutStatusUpcoming,
		Competitor1ID:    competitor1ID,
		Competitor2ID:    competitor2ID,
	}
	if err := s.repo.CreateBout(ctx, bout); err != nil {
		return nil, errs.HumaError(fmt.Errorf("create bout: %w", err))
	}

	return &BoutOutput{Body: NewBoutResponse(*bout)}, nil
}

func validateBoutFields(competitor1ID, competitor2ID uuid.UUID, pointsToWin int, timeLimitSeconds *int, groupNumber int) error {
	if competitor1ID == competitor2ID {
		return errs.Public("competitor_1_id and competitor_2_id must be different", errs.ErrInvalidInput)
	}
	if pointsToWin <= 0 {
		return errs.Public("points_to_win must be greater than 0", errs.ErrInvalidInput)
	}
	if timeLimitSeconds != nil && *timeLimitSeconds <= 0 {
		return errs.Public("time_limit_seconds must be greater than 0", errs.ErrInvalidInput)
	}
	if groupNumber < 0 {
		return errs.Public("group_number must not be negative", errs.ErrInvalidInput)
	}

	return nil
}

// A pool reaches its tournament through its stage and event, so the database
// cannot enforce that a bout and its pool share a tournament.
func (s *boutService) validatePool(ctx context.Context, poolID *uuid.UUID, tournamentID uuid.UUID) error {
	if poolID == nil {
		return nil
	}

	poolTournamentID, err := s.pools.GetPoolTournamentID(ctx, *poolID)
	if err != nil {
		if errors.Is(err, errs.ErrNotFound) {
			return errs.Public("pool_id must reference an existing pool", errs.ErrInvalidInput)
		}
		return fmt.Errorf("get pool tournament: %w", err)
	}
	if poolTournamentID != tournamentID {
		return errs.Public("pool_id must reference a pool in the bout's tournament", errs.ErrInvalidInput)
	}

	return nil
}

func parseOptionalUUID(raw *string, field string) (*uuid.UUID, error) {
	if raw == nil {
		return nil, nil
	}

	id, err := utils.ParseUUID(*raw, field)
	if err != nil {
		return nil, err
	}

	return &id, nil
}

func (s *boutService) GetBoutByID(ctx context.Context, input *BoutIDInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	bout, err := s.repo.GetBoutByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get bout: %w", err))
	}

	return &BoutOutput{Body: NewBoutResponse(*bout)}, nil
}

func (s *boutService) ListBouts(ctx context.Context, input *BoutListInput) (*BoutListOutput, error) {
	if input.Status != "" && !input.Status.IsValid() {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("unknown status %q", input.Status), errs.ErrInvalidInput))
	}

	tournamentID, err := utils.ParseOptionalUUID(input.TournamentID, "tournament_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	poolID, err := utils.ParseOptionalUUID(input.PoolID, "pool_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	ids, err := utils.ParseUUIDList(input.IDs, "ids")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if len(ids) > BoutMaxIDs {
		return nil, errs.HumaError(errs.Public(
			fmt.Sprintf("ids must not contain more than %d values", BoutMaxIDs), errs.ErrInvalidInput))
	}

	limit := input.Limit
	if limit <= 0 {
		limit = BoutDefaultPageSize
	}
	limit = utils.Clamp(limit, BoutMinPageSize, BoutMaxPageSize)
	offset := max(input.Offset, 0)

	bouts, total, err := s.repo.ListBouts(ctx, BoutListFilter{
		TournamentID: tournamentID,
		PoolID:       poolID,
		IDs:          ids,
		Status:       input.Status,
		Limit:        limit,
		Offset:       offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list bouts: %w", err))
	}

	data := make([]BoutResponse, 0, len(bouts))
	for _, listed := range bouts {
		data = append(data, NewBoutResponse(listed))
	}

	return &BoutListOutput{Body: BoutListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func (s *boutService) ListCompetitorBouts(ctx context.Context, input *CompetitorBoutsInput) (*CompetitorBoutsOutput, error) {
	competitorID, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	rows, err := s.repo.ListCompetitorBouts(ctx, competitorID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list competitor bouts: %w", err))
	}

	data := make([]CompetitorBoutResponse, 0, len(rows))
	for _, row := range rows {
		data = append(data, newCompetitorBoutResponse(row))
	}

	return &CompetitorBoutsOutput{Body: CompetitorBoutsBody{Data: data}}, nil
}

func (s *boutService) UpdateBoutByID(ctx context.Context, input *BoutUpdateInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	update, err := s.boutUpdateFrom(ctx, id, input.Body)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if _, err := s.loadAuthorized(ctx, id, s.requireAdmin); err != nil {
		return nil, errs.HumaError(err)
	}

	err = s.repo.UpdateBoutByID(ctx, id, update)

	return s.afterUpdate(ctx, id, err, "only an upcoming bout can be edited")
}

// loadAuthorized keeps a missing bout a 404 for every caller, then lets
// authorize refuse the caller.
func (s *boutService) loadAuthorized(
	ctx context.Context,
	id uuid.UUID,
	authorize func(context.Context, *Bout) error,
) (*Bout, error) {
	bout, err := s.repo.GetBoutByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("get bout: %w", err)
	}
	if err := authorize(ctx, bout); err != nil {
		return nil, fmt.Errorf("authorize bout: %w", err)
	}

	return bout, nil
}

func (s *boutService) requireAdmin(ctx context.Context, bout *Bout) error {
	return tournamentuser.RequireRole(ctx, s.memberships, bout.TournamentID, tournamentuser.TournamentUserRoleAdmin)
}

func (s *boutService) requireReferee(ctx context.Context, bout *Bout) error {
	return tournamentuser.RequireRole(ctx, s.memberships, bout.TournamentID, tournamentuser.TournamentUserRoleReferee)
}

func (s *boutService) requireAssignedReferee(ctx context.Context, bout *Bout) error {
	return tournamentuser.RequireAssignedReferee(ctx, s.memberships, bout.TournamentID, bout.RefereeID)
}

func (s *boutService) boutUpdateFrom(ctx context.Context, id uuid.UUID, body BoutUpdateBody) (BoutUpdate, error) {
	var update BoutUpdate
	var err error

	if update.RefereeID, err = utils.ParseClearableUUID(body.RefereeID, "referee_id"); err != nil {
		return update, err
	}
	if update.Competitor1ID, err = parseOptionalUUID(body.Competitor1ID, "competitor_1_id"); err != nil {
		return update, err
	}
	if update.Competitor2ID, err = parseOptionalUUID(body.Competitor2ID, "competitor_2_id"); err != nil {
		return update, err
	}
	if err := s.validateCompetitorPair(ctx, id, update.Competitor1ID, update.Competitor2ID); err != nil {
		return update, err
	}

	if body.PointsToWin != nil {
		if *body.PointsToWin <= 0 {
			return update, errs.Public("points_to_win must be greater than 0", errs.ErrInvalidInput)
		}
		update.PointsToWin = body.PointsToWin
	}
	if body.TimeLimitSeconds != nil {
		if *body.TimeLimitSeconds <= 0 {
			return update, errs.Public("time_limit_seconds must be greater than 0", errs.ErrInvalidInput)
		}
		update.TimeLimitSeconds = body.TimeLimitSeconds
	}
	if body.GroupNumber != nil {
		if *body.GroupNumber < 0 {
			return update, errs.Public("group_number must not be negative", errs.ErrInvalidInput)
		}
		update.GroupNumber = body.GroupNumber
	}

	update.Location = body.Location
	update.StartTime = body.StartTime

	if update.Location == nil && update.StartTime == nil && update.RefereeID == nil &&
		update.TimeLimitSeconds == nil && update.PointsToWin == nil && update.GroupNumber == nil &&
		update.Competitor1ID == nil && update.Competitor2ID == nil {
		return update, errs.Public("provide at least one field to update", errs.ErrInvalidInput)
	}

	return update, nil
}

// A tableau bout's fencers must match its entry rows, or the event's tableau
// cannot be built. When only one competitor is supplied, the other side of the
// pair comes from the stored row, so the distinctness check needs that read too.
func (s *boutService) validateCompetitorPair(ctx context.Context, id uuid.UUID, competitor1ID, competitor2ID *uuid.UUID) error {
	if competitor1ID == nil && competitor2ID == nil {
		return nil
	}
	if competitor1ID != nil && competitor2ID != nil && *competitor1ID == *competitor2ID {
		return errs.Public("competitor_1_id and competitor_2_id must be different", errs.ErrInvalidInput)
	}

	stored, err := s.repo.GetBoutByID(ctx, id)
	if err != nil {
		return err
	}
	if stored.DirectEliminationID != nil {
		return errs.Public("competitors of a tableau bout cannot be changed", errs.ErrConflict)
	}
	if competitor1ID != nil && competitor2ID != nil {
		return nil
	}

	other := stored.Competitor2ID
	changed := competitor1ID
	if competitor2ID != nil {
		other = stored.Competitor1ID
		changed = competitor2ID
	}
	if *changed == other {
		return errs.Public("competitor_1_id and competitor_2_id must be different", errs.ErrInvalidInput)
	}

	return nil
}

func (s *boutService) ClaimBout(ctx context.Context, input *BoutIDInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if _, err := s.loadAuthorized(ctx, id, s.requireReferee); err != nil {
		return nil, errs.HumaError(err)
	}

	caller, _ := session.UserIDFrom(ctx) // RequireRole already refused a missing caller
	err = s.repo.ClaimBoutByID(ctx, id, caller)

	return s.afterUpdate(ctx, id, err, "only an upcoming bout with no other referee can be claimed")
}

func (s *boutService) StartBout(ctx context.Context, input *BoutIDInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	bout, err := s.loadAuthorized(ctx, id, s.requireAssignedReferee)
	if err != nil {
		return nil, errs.HumaError(err)
	}

	tourney, err := s.tournaments.GetTournamentByID(ctx, bout.TournamentID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get tournament: %w", err))
	}
	if tourney.Status != tournament.TournamentStatusActive {
		return nil, errs.HumaError(errs.Public(
			"bouts can only be started in an active tournament", errs.ErrConflict))
	}

	now := time.Now().UTC()
	err = s.repo.TransitionBoutByID(ctx, id, BoutTransition{
		To:        BoutStatusActive,
		StartedAt: &now,
		From:      []BoutStatus{BoutStatusUpcoming},
	})

	return s.afterUpdate(ctx, id, err, "only an upcoming bout can be started")
}

func (s *boutService) EndBout(ctx context.Context, input *BoutIDInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	if _, err := s.loadAuthorized(ctx, id, s.requireAssignedReferee); err != nil {
		return nil, errs.HumaError(err)
	}

	completedAt := time.Now().UTC()
	err = s.repo.EndBoutByID(ctx, id, completedAt, directelimination.AdvanceWinner)
	if directelimination.IsAdvanceRefused(err) {
		return nil, errs.HumaError(fmt.Errorf("end bout: %w", err))
	}

	return s.afterUpdate(ctx, id, err, "only an active bout can be ended")
}

func (s *boutService) SetRefereeMode(ctx context.Context, input *BoutRefereeModeInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	stored, err := s.loadAuthorized(ctx, id, s.requireAssignedReferee)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	conflict := "how to referee this bout has already been chosen"
	if stored.Status == BoutStatusEnded {
		conflict = "an ended bout's referee mode can't be chosen"
	}

	err = s.repo.SetRefereeModeByID(ctx, id, input.Body.RefereeMode)

	return s.afterUpdate(ctx, id, err, conflict)
}

func (s *boutService) SaveBoutClock(ctx context.Context, input *BoutClockInput) (*BoutOutput, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if input.Body.ElapsedMs < 0 {
		return nil, errs.HumaError(errs.Public("elapsed_ms must not be negative", errs.ErrInvalidInput))
	}

	bout, err := s.loadAuthorized(ctx, id, s.requireAssignedReferee)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if input.Body.ElapsedMs > bout.ClockLimitMs() {
		return nil, errs.HumaError(errs.Public("elapsed_ms must not exceed the bout's time limit", errs.ErrInvalidInput))
	}

	err = s.repo.SaveBoutClockByID(ctx, id, BoutClock{
		ElapsedMs:  input.Body.ElapsedMs,
		RecordedAt: input.Body.RecordedAt.UTC(),
	})

	return s.afterUpdate(ctx, id, err, "only an active bout's clock can be saved")
}

func (s *boutService) DeleteBoutByID(ctx context.Context, input *BoutIDInput) (*struct{}, error) {
	id, err := utils.ParseUUID(input.ID, "id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	stored, err := s.loadAuthorized(ctx, id, s.requireAdmin)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	// Its winner may already be seated in the next round, or have ended the DE and event.
	if stored.DirectEliminationID != nil {
		return nil, errs.HumaError(errs.Public("a tableau bout can't be deleted", errs.ErrConflict))
	}

	if err := s.repo.DeleteBoutByID(ctx, id); err != nil {
		if errors.Is(err, errPoolStageConfirmed) {
			return nil, errs.HumaError(fmt.Errorf("delete bout: %w",
				errs.Public("a bout can't be deleted once its pool results are confirmed", errs.ErrConflict)))
		}
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(fmt.Errorf("delete bout: %w",
				errs.Public("an active bout cannot be deleted", err)))
		}

		return nil, errs.HumaError(fmt.Errorf("delete bout: %w", err))
	}

	return nil, nil
}

func (s *boutService) afterUpdate(
	ctx context.Context,
	id uuid.UUID,
	err error,
	conflictMessage string,
) (*BoutOutput, error) {
	if err != nil {
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(fmt.Errorf("update bout: %w",
				errs.Public(conflictMessage, err)))
		}

		return nil, errs.HumaError(fmt.Errorf("update bout: %w", err))
	}

	bout, err := s.repo.GetBoutByID(ctx, id)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get updated bout: %w", err))
	}

	return &BoutOutput{Body: NewBoutResponse(*bout)}, nil
}

// MoveReferee assigns a tournament's referee to a pool or bout, first clearing what
// they held when given, as one change (§10.3).
func (s *boutService) MoveReferee(ctx context.Context, input *RefereeMoveInput) (*struct{}, error) {
	tournamentID, err := utils.ParseUUID(input.TournamentID, "tournament_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	refereeID, err := utils.ParseUUID(input.UserID, "user_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	// The target is always a pool or a pool bout; the Assign modal offers nothing else.
	to, err := refereePlaceFrom(input.Body.To, "to")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	if to.PoolID == uuid.Nil {
		return nil, errs.HumaError(errs.Public("to.pool_id is required", errs.ErrInvalidInput))
	}
	// The pools named in the request, checked against the tournament below. A tableau
	// bout source has no pool, so the repository scopes it by tournament instead.
	places := []RefereePlace{to}
	var from *RefereePlace
	if input.Body.From != nil {
		place, err := refereePlaceFrom(*input.Body.From, "from")
		if err != nil {
			return nil, errs.HumaError(err)
		}
		from = &place
		if place.PoolID != uuid.Nil {
			places = append(places, place)
		}
	}

	// Only an admin moves referees, and only someone on the staff as a referee can be moved.
	if err := tournamentuser.RequireRole(ctx, s.memberships, tournamentID, tournamentuser.TournamentUserRoleAdmin); err != nil {
		return nil, errs.HumaError(fmt.Errorf("move referee: %w", err))
	}
	membership, err := s.memberships.GetTournamentUser(ctx, tournamentID, refereeID)
	if errors.Is(err, errs.ErrNotFound) || (err == nil && membership.Role != tournamentuser.TournamentUserRoleReferee) {
		return nil, errs.HumaError(errs.Public("user_id is not a referee of this tournament", errs.ErrInvalidInput))
	}
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get tournament user: %w", err))
	}
	// Stops an admin of this tournament from moving a referee into another tournament's pool.
	for _, place := range places {
		poolTournament, err := s.pools.GetPoolTournamentID(ctx, place.PoolID)
		if err != nil {
			return nil, errs.HumaError(fmt.Errorf("get pool: %w", err))
		}
		if poolTournament != tournamentID {
			return nil, errs.HumaError(errs.Public("pool_id is not a pool of this tournament", errs.ErrInvalidInput))
		}
	}

	// One transaction: if the assign fails, the clear rolls back with it.
	err = s.repo.MoveReferee(ctx, tournamentID, refereeID, from, to)
	if errors.Is(err, errs.ErrConflict) {
		err = errs.Public("only an upcoming bout, or a pool that hasn't started, can lose its referee or take this one", err)
	}
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("move referee: %w", err))
	}

	return nil, nil
}

func refereePlaceFrom(body RefereePlaceBody, field string) (RefereePlace, error) {
	poolID, err := parseOptionalUUID(body.PoolID, field+".pool_id")
	if err != nil {
		return RefereePlace{}, err
	}
	boutID, err := parseOptionalUUID(body.BoutID, field+".bout_id")
	if err != nil {
		return RefereePlace{}, err
	}
	if poolID == nil && boutID == nil {
		return RefereePlace{}, errs.Public(field+".pool_id is required", errs.ErrInvalidInput)
	}
	place := RefereePlace{BoutID: boutID}
	if poolID != nil {
		place.PoolID = *poolID
	}
	return place, nil
}
