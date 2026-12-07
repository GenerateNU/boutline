package directelimination

import (
	"errors"
	"fmt"
	"time"

	"boutline/internal/features/pool"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const drawBoutStatusEnded = "ended"

// ErrTableauBoutTied doesn't wrap errs.ErrConflict; the bout service words it.
var ErrTableauBoutTied = errors.New("tableau bout tied")

type feederBout struct {
	TournamentID          uuid.UUID `gorm:"column:tournament_id"`
	Slot                  int       `gorm:"column:slot"`
	Status                string    `gorm:"column:status"`
	PointsToWin           int       `gorm:"column:points_to_win"`
	TimeLimitSeconds      int       `gorm:"column:time_limit_seconds"`
	Competitor1ID         uuid.UUID `gorm:"column:competitor_1_id"`
	Competitor2ID         uuid.UUID `gorm:"column:competitor_2_id"`
	AdvantageCompetitorID *uuid.UUID
	Competitor1Score      int `gorm:"column:competitor_1_score"`
	Competitor2Score      int `gorm:"column:competitor_2_score"`
}

// EndBoutTx runs end, which must end the bout, and for a tableau bout advances its winner
// in the same transaction: the final completes the direct elimination and its event, any
// other round seats the next-round bout once both feeders are decided. Lock order is
// tournament (draw only), direct elimination, ended bout, new bout, event.
func EndBoutTx(tx *gorm.DB, boutID uuid.UUID, endedAt time.Time, end func(tx *gorm.DB) error) error {
	var placement struct {
		DirectEliminationID *uuid.UUID
		RoundSize           int
		Slot                int
	}
	err := tx.Raw(`SELECT direct_elimination_id, round_size, slot FROM bouts WHERE id = ?`, boutID).Scan(&placement).Error
	if err != nil {
		return fmt.Errorf("select placement of bout %s: %w", boutID, err)
	}
	if placement.DirectEliminationID == nil {
		return end(tx)
	}
	deID := *placement.DirectEliminationID

	eventID, _, err := lockDirectEliminationTx(tx, deID)
	if err != nil {
		return err
	}
	if err := end(tx); err != nil {
		return err
	}

	// The ended bout and its sibling with live touch totals.
	next := (placement.Slot + 1) / 2
	var feeders []feederBout
	err = tx.Raw(`
SELECT b.tournament_id, b.slot, b.status, b.points_to_win, b.time_limit_seconds,
       b.competitor_1_id, b.competitor_2_id, b.advantage_competitor_id,
       COALESCE(SUM(s.points) FILTER (WHERE s.competitor_id = b.competitor_1_id), 0)::bigint AS competitor_1_score,
       COALESCE(SUM(s.points) FILTER (WHERE s.competitor_id = b.competitor_2_id), 0)::bigint AS competitor_2_score
FROM bouts b
LEFT JOIN scorings s ON s.bout_id = b.id AND s.revoked_at IS NULL
WHERE b.direct_elimination_id = ? AND b.round_size = ? AND b.slot IN (?, ?)
GROUP BY b.id`, deID, placement.RoundSize, 2*next-1, 2*next).Scan(&feeders).Error
	if err != nil {
		return fmt.Errorf("select bouts feeding next round of bout %s: %w", boutID, err)
	}

	winners := make(map[int]uuid.UUID, 2)
	var ended feederBout
	for _, feeder := range feeders {
		if feeder.Status != drawBoutStatusEnded {
			continue
		}
		winner := pool.WinnerID(feeder.Competitor1ID, feeder.Competitor2ID,
			feeder.Competitor1Score, feeder.Competitor2Score, feeder.AdvantageCompetitorID)
		if feeder.Slot == placement.Slot {
			ended = feeder
			if winner == nil {
				return fmt.Errorf("end bout %s: %w", boutID, ErrTableauBoutTied)
			}
		}
		if winner != nil {
			winners[feeder.Slot] = *winner
		}
	}

	if placement.RoundSize == 2 {
		return completeDirectEliminationTx(tx, deID, eventID, endedAt)
	}

	var seeds []uuid.UUID
	err = tx.Table("direct_elimination_entries").
		Where("direct_elimination_id = ?", deID).
		Order("seed").
		Pluck("competitor_id", &seeds).Error
	if err != nil {
		return fmt.Errorf("select entries of direct elimination %s: %w", deID, err)
	}

	pairing, ready := NextRoundPairing(seeds, placement.RoundSize, placement.Slot, winners)
	if !ready {
		return nil
	}

	// Seats the next-round bout once; a racing or retried end inserts nothing.
	err = tx.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "direct_elimination_id"}, {Name: "round_size"}, {Name: "slot"}},
		DoNothing: true,
	}).Create(&DrawBout{
		TournamentID:        ended.TournamentID,
		DirectEliminationID: deID,
		RoundSize:           placement.RoundSize / 2,
		Slot:                pairing.Slot,
		Competitor1ID:       pairing.Top,
		Competitor2ID:       pairing.Bottom,
		PointsToWin:         ended.PointsToWin,
		TimeLimitSeconds:    ended.TimeLimitSeconds,
		Status:              drawBoutStatusUpcoming,
	}).Error
	if err != nil {
		return fmt.Errorf("seat next round after bout %s: %w", boutID, err)
	}

	return nil
}
