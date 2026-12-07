package eventresult

import (
	"slices"

	"github.com/google/uuid"
)

type PoolStageResultFilter struct {
	Status PoolStageResultStatus // empty keeps every status
	Pool   int                   // 0 keeps every pool
}

// A nil matches keeps everyone; a non-nil one keeps only its members.
func filterPoolStageResults(rows []PoolStageResultRow, filter PoolStageResultFilter, matches map[uuid.UUID]struct{}) []PoolStageResultRow {
	kept := make([]PoolStageResultRow, 0, len(rows))
	for _, row := range rows {
		if _, ok := matches[row.Fencer.CompetitorID]; matches != nil && !ok {
			continue
		}
		if filter.Status != "" && row.Status != filter.Status {
			continue
		}
		if filter.Pool != 0 && row.Fencer.PoolNumber != filter.Pool {
			continue
		}
		kept = append(kept, row)
	}

	return kept
}

func poolStageResultOptions(rows []PoolStageResultRow) PoolStageResultListOptions {
	options := PoolStageResultListOptions{Statuses: []PoolStageResultStatus{}, PoolNumbers: []int{}}
	for _, status := range []PoolStageResultStatus{
		PoolStageResultStatusPending, PoolStageResultStatusAdvanced, PoolStageResultStatusEliminated,
	} {
		if slices.ContainsFunc(rows, func(row PoolStageResultRow) bool { return row.Status == status }) {
			options.Statuses = append(options.Statuses, status)
		}
	}
	for _, row := range rows {
		if !slices.Contains(options.PoolNumbers, row.Fencer.PoolNumber) {
			options.PoolNumbers = append(options.PoolNumbers, row.Fencer.PoolNumber)
		}
	}
	slices.Sort(options.PoolNumbers)

	return options
}
