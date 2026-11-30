package scoring

import (
	"boutline/internal/errs"
	"boutline/internal/features/bout"
	"boutline/internal/utils"

	"github.com/google/uuid"
)

// newScoring builds the row a create body asks for. For a card the server decides
// who the points go to and how many, so a client can't record an inconsistent card.
// priorCard says the carded fencer already has a live card, so a yellow counts as red.
func newScoring(body ScoringCreateBody, match *bout.Bout, priorCard bool) (*Scoring, error) {
	kind := body.Kind
	if kind == "" {
		kind = ScoringKindTouch
	}

	switch kind {
	case ScoringKindTouch:
		if body.CardedCompetitorID != "" {
			return nil, errs.Public("carded_competitor_id is only for a card", errs.ErrInvalidInput)
		}
		competitorID, err := utils.ParseUUID(body.CompetitorID, "competitor_id")
		if err != nil {
			return nil, err
		}
		return &Scoring{Kind: kind, Points: body.Points, CompetitorID: competitorID, BoutID: match.ID}, nil
	case ScoringKindYellow, ScoringKindRed:
		if body.CompetitorID != "" {
			return nil, errs.Public("a card takes carded_competitor_id, not competitor_id", errs.ErrInvalidInput)
		}
		carded, err := utils.ParseUUID(body.CardedCompetitorID, "carded_competitor_id")
		if err != nil {
			return nil, err
		}
		opponent, ok := opponentOf(match, carded)
		if !ok {
			return nil, errs.Public("carded_competitor_id must be one of the bout's competitors", errs.ErrInvalidInput)
		}
		if kind == ScoringKindYellow && priorCard {
			kind = ScoringKindYellowRed
		}
		if kind == ScoringKindYellow {
			return &Scoring{Kind: kind, Points: 0, CompetitorID: carded, CardedCompetitorID: &carded, BoutID: match.ID}, nil
		}
		return &Scoring{Kind: kind, Points: 1, CompetitorID: opponent, CardedCompetitorID: &carded, BoutID: match.ID}, nil
	default:
		return nil, errs.Public("kind must be touch, yellow or red", errs.ErrInvalidInput)
	}
}

func opponentOf(match *bout.Bout, competitorID uuid.UUID) (uuid.UUID, bool) {
	switch competitorID {
	case match.Competitor1ID:
		return match.Competitor2ID, true
	case match.Competitor2ID:
		return match.Competitor1ID, true
	default:
		return uuid.Nil, false
	}
}
