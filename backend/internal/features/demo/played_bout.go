package demo

import (
	"math/rand/v2"
	"time"

	"boutline/internal/features/bout"
	"boutline/internal/features/scoring"

	"github.com/google/uuid"
)

const (
	poolPointsToWin  = 5
	dePointsToWin    = 15
	timeLimitSeconds = 180
)

// player fences bouts one after another on a timeline, the referee scoring each touch.
type player struct {
	rng      *rand.Rand
	strength map[uuid.UUID]int
	timeline *timeline
	referee  uuid.UUID
	scorings []scoring.Scoring
}

// play ends b with a decided score and one touch row per point, and returns the winner.
func (p *player) play(b *bout.Bout) uuid.UUID {
	start, end := p.timeline.next()
	score1, score2 := scoreBout(p.rng, p.strength[b.Competitor1ID], p.strength[b.Competitor2ID], b.PointsToWin)

	b.Status = bout.BoutStatusEnded
	b.RefereeID = &p.referee
	b.RefereeMode = ptr(bout.RefereeModeUntimed)
	b.StartedAt = &start
	b.CompletedAt = &end
	b.UpdatedAt = end

	sides := p.touchOrder(score1, score2)
	for i, firstSide := range sides {
		// Spread across the bout so every touch has its own moment.
		at := start.Add(boutDuration * time.Duration(i+1) / time.Duration(len(sides)+1))
		competitorID := b.Competitor2ID
		if firstSide {
			competitorID = b.Competitor1ID
		}
		p.scorings = append(p.scorings, scoring.Scoring{
			CreatedBy:    p.referee,
			Kind:         scoring.ScoringKindTouch,
			Points:       1,
			CompetitorID: competitorID,
			BoutID:       b.ID,
			CreatedAt:    at,
			UpdatedAt:    at,
		})
	}

	if score1 > score2 {
		return b.Competitor1ID
	}

	return b.Competitor2ID
}

// touchOrder lists who scored each touch, true for the first competitor. The last touch
// is the winner's, so the bout ends the moment it is decided.
func (p *player) touchOrder(score1, score2 int) []bool {
	winnerIsFirst := score1 > score2
	winnerScore, loserScore := max(score1, score2), min(score1, score2)

	sides := make([]bool, 0, winnerScore+loserScore)
	for range winnerScore - 1 {
		sides = append(sides, winnerIsFirst)
	}
	for range loserScore {
		sides = append(sides, !winnerIsFirst)
	}
	p.rng.Shuffle(len(sides), func(i, j int) { sides[i], sides[j] = sides[j], sides[i] })

	return append(sides, winnerIsFirst)
}
