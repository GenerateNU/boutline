package scoring

import (
	"context"
	"errors"
	"fmt"
	"time"

	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

const (
	ScoringMinPageSize     = 1
	ScoringDefaultPageSize = 20
	ScoringMaxPageSize     = 100
)

type ScoringService interface {
	CreateScoring(ctx context.Context, input *ScoringCreateInput) (*ScoringOutput, error)
	GetScoringByID(ctx context.Context, input *ScoringIDInput) (*ScoringOutput, error)
	RevokeScoring(ctx context.Context, input *ScoringRevokeInput) (*ScoringOutput, error)
	ListScoring(ctx context.Context, input *ScoringListInput) (*ScoringListOutput, error)
	UpdateScoringByID(ctx context.Context, input *ScoringUpdateInput) (*ScoringOutput, error)
	GetScoringHistory(ctx context.Context, input *ScoringHistoryInput) (*ScoringHistoryOutput, error)
	RecordBoutResult(ctx context.Context, input *BoutResultInput) (*BoutResultOutput, error)
}

// BoutLookup is the slice of bout.BoutRepository the scoring service needs.
type BoutLookup interface {
	GetBoutByID(ctx context.Context, id uuid.UUID) (*bout.Bout, error)
}

type scoringService struct {
	repo        ScoringRepository
	bouts       BoutLookup
	memberships tournamentuser.MembershipLookup
}

func NewScoringService(
	repo ScoringRepository,
	bouts BoutLookup,
	memberships tournamentuser.MembershipLookup,
) ScoringService {
	return &scoringService{repo: repo, bouts: bouts, memberships: memberships}
}

// requireAssignedReferee loads the bout and checks the caller is its assigned referee.
func (s *scoringService) requireAssignedReferee(ctx context.Context, boutID uuid.UUID) (*bout.Bout, error) {
	match, err := s.bouts.GetBoutByID(ctx, boutID)
	if err != nil {
		return nil, fmt.Errorf("get bout: %w", err)
	}

	if err := tournamentuser.RequireAssignedReferee(ctx, s.memberships, match.TournamentID, match.RefereeID); err != nil {
		return nil, err
	}

	return match, nil
}

var errBoutNotActivePublic = errs.Public("scores can only change while the bout is active", errs.ErrConflict)

func (s *scoringService) CreateScoring(
	ctx context.Context,
	input *ScoringCreateInput,
) (*ScoringOutput, error) {
	createdBy, err := utils.ParseUUID(input.Body.CreatedBy, "created_by")
	if err != nil {
		return nil, errs.HumaError(err)
	}
	boutID, err := utils.ParseUUID(input.Body.BoutID, "bout_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	match, err := s.requireAssignedReferee(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("create scoring: %w", err))
	}
	if match.Status != bout.BoutStatusActive {
		return nil, errs.HumaError(errBoutNotActivePublic)
	}

	priorCard, err := s.hasPriorCard(ctx, input.Body)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	scoring, err := newScoring(input.Body, match, priorCard)
	if err != nil {
		return nil, errs.HumaError(err)
	}
	scoring.CreatedBy = createdBy

	if err := s.repo.CreateScoring(ctx, scoring); err != nil {
		if errors.Is(err, errBoutNotActive) {
			return nil, errs.HumaError(errBoutNotActivePublic)
		}
		return nil, errs.HumaError(fmt.Errorf("create scoring: %w", err))
	}

	return &ScoringOutput{Body: newScoringResponse(*scoring)}, nil
}

// hasPriorCard reports whether a yellow card's fencer already has a live card, which
// turns the yellow into a red. Other kinds don't depend on earlier cards.
func (s *scoringService) hasPriorCard(ctx context.Context, body ScoringCreateBody) (bool, error) {
	if body.Kind != ScoringKindYellow {
		return false, nil
	}
	carded, err := utils.ParseUUID(body.CardedCompetitorID, "carded_competitor_id")
	if err != nil {
		return false, err
	}
	boutID, err := utils.ParseUUID(body.BoutID, "bout_id")
	if err != nil {
		return false, err
	}

	found, err := s.repo.HasLiveCard(ctx, boutID, carded)
	if err != nil {
		return false, fmt.Errorf("check prior card: %w", err)
	}

	return found, nil
}

func (s *scoringService) GetScoringByID(
	ctx context.Context,
	input *ScoringIDInput,
) (*ScoringOutput, error) {
	scoring, err := s.repo.GetScoringByID(ctx, input.ID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get scoring: %w", err))
	}

	return &ScoringOutput{Body: newScoringResponse(*scoring)}, nil
}

func (s *scoringService) ListScoring(
	ctx context.Context,
	input *ScoringListInput,
) (*ScoringListOutput, error) {
	BoutID, err := utils.ParseUUID(input.BoutID, "bout_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	limit := input.Limit
	if limit <= 0 {
		limit = ScoringDefaultPageSize
	}
	limit = utils.Clamp(limit, ScoringMinPageSize, ScoringMaxPageSize)
	offset := max(input.Offset, 0)

	scores, total, err := s.repo.ListScoring(ctx, ScoringListFilter{
		BoutID:         &BoutID,
		IncludeRevoked: input.IncludeRevoked,
		Limit:          limit,
		Offset:         offset,
	})
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list scoring: %w", err))
	}

	data := make([]ScoringResponse, 0, len(scores))
	for _, listed := range scores {
		data = append(data, newScoringResponse(listed))
	}

	return &ScoringListOutput{Body: ScoringListBody{
		Data:   data,
		Total:  total,
		Limit:  limit,
		Offset: offset,
	}}, nil
}

func (s *scoringService) UpdateScoringByID(
	ctx context.Context,
	input *ScoringUpdateInput,
) (*ScoringOutput, error) {
	scoring, err := s.repo.GetScoringByID(ctx, input.ID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get scoring: %w", err))
	}

	match, err := s.requireAssignedReferee(ctx, scoring.BoutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("update scoring: %w", err))
	}

	if scoring.RevokedAt != nil {
		return nil, errs.HumaError(errs.Public(
			"score has been revoked and can no longer be edited", errs.ErrConflict))
	}
	if match.Status != bout.BoutStatusActive {
		return nil, errs.HumaError(errBoutNotActivePublic)
	}
	if scoring.CardedCompetitorID != nil {
		return nil, errs.HumaError(errs.Public(
			"a card can't be edited; revoke it and give a new one", errs.ErrConflict))
	}

	if input.Body.Points == nil && input.Body.CompetitorID == nil {
		return nil, errs.HumaError(errs.Public("no fields to update", errs.ErrInvalidInput))
	}

	if input.Body.Points != nil {
		scoring.Points = *input.Body.Points
	}

	if input.Body.CompetitorID != nil {
		competitorID, err := utils.ParseUUID(*input.Body.CompetitorID, "competitor_id")
		if err != nil {
			return nil, errs.HumaError(err)
		}
		scoring.CompetitorID = competitorID
	}

	if err := s.repo.UpdateScoring(ctx, scoring); err != nil {
		if errors.Is(err, errBoutNotActive) {
			return nil, errs.HumaError(errBoutNotActivePublic)
		}
		return nil, errs.HumaError(fmt.Errorf("update scoring: %w", err))
	}

	return &ScoringOutput{Body: newScoringResponse(*scoring)}, nil
}

func (s *scoringService) RevokeScoring(
	ctx context.Context,
	input *ScoringRevokeInput,
) (*ScoringOutput, error) {
	revokedBy, err := utils.ParseUUID(input.Body.RevokedBy, "revoked_by")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	scoring, err := s.repo.GetScoringByID(ctx, input.ID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get scoring: %w", err))
	}

	match, err := s.requireAssignedReferee(ctx, scoring.BoutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("revoke scoring: %w", err))
	}

	if scoring.RevokedAt != nil {
		return nil, errs.HumaError(errs.Public("score has already been revoked", errs.ErrConflict))
	}
	if match.Status != bout.BoutStatusActive {
		return nil, errs.HumaError(errBoutNotActivePublic)
	}

	now := time.Now()
	scoring.RevokedAt = &now
	scoring.RevokedBy = &revokedBy

	if err := s.repo.RevokeScoring(ctx, scoring); err != nil {
		if errors.Is(err, errBoutNotActive) {
			return nil, errs.HumaError(errBoutNotActivePublic)
		}
		if errors.Is(err, errs.ErrConflict) {
			return nil, errs.HumaError(errs.Public("score has already been revoked", errs.ErrConflict))
		}
		return nil, errs.HumaError(fmt.Errorf("revoke scoring: %w", err))
	}

	return &ScoringOutput{Body: newScoringResponse(*scoring)}, nil
}

func (s *scoringService) GetScoringHistory(
	ctx context.Context,
	input *ScoringHistoryInput,
) (*ScoringHistoryOutput, error) {
	boutID, err := utils.ParseUUID(input.BoutID, "bout_id")
	if err != nil {
		return nil, errs.HumaError(err)
	}

	match, err := s.bouts.GetBoutByID(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("get bout: %w", err))
	}

	scores, err := s.repo.ListScoringHistory(ctx, boutID)
	if err != nil {
		return nil, errs.HumaError(fmt.Errorf("list scoring history: %w", err))
	}

	return &ScoringHistoryOutput{Body: ScoringHistoryBody{Data: newHistoryEntries(match, scores)}}, nil
}

// newHistoryEntries replays the scores, which arrive newest first, from the oldest.
func newHistoryEntries(match *bout.Bout, scores []Scoring) []ScoringHistoryEntry {
	competitor1, competitor2 := 0, 0

	entries := make([]ScoringHistoryEntry, len(scores))
	for i := len(scores) - 1; i >= 0; i-- {
		scoring := scores[i]
		scored1, scored2 := competitor1, competitor2
		switch scoring.CompetitorID {
		case match.Competitor1ID:
			scored1 += scoring.Points
		case match.Competitor2ID:
			scored2 += scoring.Points
		}
		// A revoked score still shows the score it produced, but later scores no longer build on it.
		if scoring.RevokedAt == nil {
			competitor1, competitor2 = scored1, scored2
		}

		entries[i] = ScoringHistoryEntry{
			ID:                 scoring.ID,
			Kind:               scoring.Kind,
			CompetitorID:       scoring.CompetitorID.String(),
			CardedCompetitorID: optionalUUIDString(scoring.CardedCompetitorID),
			Points:             scoring.Points,
			CreatedAt:          scoring.CreatedAt,
			RevokedAt:          scoring.RevokedAt,
			Competitor1Score:   scored1,
			Competitor2Score:   scored2,
		}
	}

	return entries
}
