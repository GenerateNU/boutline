package pool

import (
	"context"
	"fmt"

	"boutline/internal/features/tournamentuser"
	"boutline/internal/utils"

	"gorm.io/gorm"
)

const poolSheetFencerJoins = "JOIN bouts b ON b.pool_id = pools.id " +
	"JOIN competitors c ON c.id IN (b.competitor_1_id, b.competitor_2_id)"

const poolSheetFencerName = "(c.first_name || ' ' || c.last_name)"

// Same club as Pool Results shows.
const poolSheetClub = "COALESCE(c.primary_club, NULLIF(c.team, ''))"

// The fencer filter accepts "First Last", "Last First" and "Last, First".
var poolSheetFencerNameForms = []string{
	poolSheetFencerName,
	"(c.last_name || ' ' || c.first_name)",
	"(c.last_name || ', ' || c.first_name)",
}

const poolSheetTitle = "('Pool ' || pools.number || COALESCE(' · ' || NULLIF(pools.strip, ''), ''))"

// Natural order: Strip 2 before Strip 10. A cleared strip is stored as "", so it sorts as unassigned.
const poolSheetStripOrder = `NULLIF(pools.strip, '') IS NULL, substring(pools.strip from '^[^0-9]*'), ` +
	`substring(pools.strip from '[0-9]+')::numeric NULLS FIRST, pools.strip, pools.number, pools.id`

// poolSheetScope picks the visible pools by event, tournament and ids, before any filter.
func poolSheetScope(ctx context.Context, db *gorm.DB, filter PoolSheetListFilter) *gorm.DB {
	query := db.Table("pools").
		Joins("JOIN pool_stages ON pool_stages.id = pools.pool_stage_id").
		Scopes(tournamentuser.VisibleTournament(ctx,
			"(SELECT events.tournament_id FROM events WHERE events.id = pool_stages.event_id)"))
	if filter.EventID != nil {
		query = query.Where("pool_stages.event_id = ?", *filter.EventID)
	}
	if filter.TournamentID != nil {
		query = query.Where("(SELECT events.tournament_id FROM events WHERE events.id = pool_stages.event_id) = ?", *filter.TournamentID)
	}
	if len(filter.IDs) > 0 {
		query = query.Where("pools.id IN ?", filter.IDs)
	}
	return query
}

func applyPoolSheetFilters(query *gorm.DB, filter PoolSheetListFilter) *gorm.DB {
	if filter.Q != "" {
		query = whereQMatches(query, filter.Q)
	}
	if filter.Fencer != "" {
		fragment, args := utils.SubstringPredicate(poolSheetFencerNameForms, filter.Fencer)
		query = whereFencerExists(query, fragment, args)
	}
	if filter.Club != "" {
		fragment, args := utils.SubstringPredicate([]string{poolSheetClub}, filter.Club)
		query = whereFencerExists(query, fragment, args)
	}
	if filter.Number != nil {
		query = query.Where("pools.number = ?", *filter.Number)
	}
	if filter.Status != nil {
		query = query.Where(poolSheetStatusCondition(*filter.Status))
	}
	return query
}

// whereFencerExists keeps pools with a fencer in one of their bouts who satisfies the predicate.
func whereFencerExists(query *gorm.DB, fragment string, args []any) *gorm.DB {
	return query.Where("EXISTS (SELECT 1 FROM bouts b JOIN competitors c ON c.id IN (b.competitor_1_id, b.competitor_2_id) "+
		"WHERE b.pool_id = pools.id AND "+fragment+")", args...)
}

// whereQMatches keeps pools whose title contains q or that have a fencer whose name or club is close to q.
func whereQMatches(query *gorm.DB, q string) *gorm.DB {
	nameFragment, nameArgs := utils.TrigramPredicate([]string{"c.first_name", "c.last_name"}, q)
	teamFragment, teamArgs := utils.TrigramPredicate([]string{poolSheetClub}, q)
	titleFragment, titleArgs := utils.SubstringPredicate([]string{poolSheetTitle}, q)

	args := append(append(nameArgs, teamArgs...), titleArgs...)
	return query.Where("(EXISTS (SELECT 1 FROM bouts b JOIN competitors c ON c.id IN (b.competitor_1_id, b.competitor_2_id) "+
		"WHERE b.pool_id = pools.id AND ("+nameFragment+" OR "+teamFragment+")) OR "+titleFragment+")", args...)
}

func poolSheetStatusCondition(status PoolSheetStatus) string {
	switch status {
	case PoolSheetStatusEnded:
		return "pools.completed_at IS NOT NULL"
	case PoolSheetStatusActive:
		return "pools.started_at IS NOT NULL AND pools.completed_at IS NULL"
	default:
		return "pools.started_at IS NULL AND pools.completed_at IS NULL"
	}
}

func poolSheetOrder(sort PoolSheetSort) string {
	switch sort {
	case PoolSheetSortStartTime:
		return "pools.start_time ASC NULLS LAST, pools.number, pools.id"
	case PoolSheetSortStrip:
		return poolSheetStripOrder
	default:
		return "pool_stages.created_at, pool_stages.id, pools.number"
	}
}

func (r *poolSheetRepository) ListPoolSheetOptions(ctx context.Context, filter PoolSheetListFilter) (PoolSheetOptionRows, error) {
	scope := func() *gorm.DB { return poolSheetScope(ctx, r.db.WithContext(ctx), filter) }

	var rows PoolSheetOptionRows
	// Distinct pool numbers, ascending.
	if err := scope().Distinct().Order("pools.number").Pluck("pools.number", &rows.PoolNumbers).Error; err != nil {
		return rows, fmt.Errorf("select pool numbers: %w", err)
	}
	// Distinct fencer full names across those pools, ascending.
	err := scope().Joins(poolSheetFencerJoins).Distinct().Order(poolSheetFencerName).
		Pluck(poolSheetFencerName, &rows.Fencers).Error
	if err != nil {
		return rows, fmt.Errorf("select pool fencers: %w", err)
	}
	// Distinct non-empty clubs across those pools, ascending.
	err = scope().Joins(poolSheetFencerJoins).Where(poolSheetClub+" <> ''").Distinct().Order(poolSheetClub).
		Pluck(poolSheetClub, &rows.Clubs).Error
	if err != nil {
		return rows, fmt.Errorf("select pool clubs: %w", err)
	}
	return rows, nil
}
