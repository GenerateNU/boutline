package test

import (
	"cmp"
	"context"
	"fmt"
	"maps"
	"slices"
	"strconv"
	"strings"

	"boutline/internal/errs"
	"boutline/internal/features/pool"

	"github.com/google/uuid"
)

var _ pool.PoolSheetRepository = (*FakePoolSheetRepository)(nil)

type FakePoolSheetRepository struct {
	Events      map[uuid.UUID][]pool.PoolSheetPoolRow // event id to its pools, already in sheet order
	Tournaments map[uuid.UUID]uuid.UUID               // event id to its tournament id
	Fencers     []pool.PoolSheetFencerRow
	Bouts       []pool.PoolSheetBoutRow
	Err         error // when set, every method fails with it

	// Reads counts the repository calls a request makes, so a test can tell one batched read from one per pool.
	Reads struct{ Snapshots, Pools, Fencers, Bouts int }
}

func (f *FakePoolSheetRepository) ListPoolSheets(
	_ context.Context,
	filter pool.PoolSheetListFilter,
) ([]pool.PoolSheetPoolRow, int64, error) {
	if f.Err != nil {
		return nil, 0, f.Err
	}

	pools := f.scoped(filter)
	pools = slices.DeleteFunc(pools, func(row pool.PoolSheetPoolRow) bool { return !f.matches(row, filter) })
	sortSheetPools(pools, filter.Sort)

	total := int64(len(pools))
	if filter.Offset >= len(pools) {
		return []pool.PoolSheetPoolRow{}, total, nil
	}

	pools = pools[filter.Offset:]
	if filter.Limit < len(pools) {
		pools = pools[:filter.Limit]
	}

	return pools, total, nil
}

// ReadSnapshot runs read directly: the fake has no concurrent writers to isolate from.
func (f *FakePoolSheetRepository) ReadSnapshot(_ context.Context, read func(repo pool.PoolSheetRepository) error) error {
	f.Reads.Snapshots++

	return read(f)
}

func (f *FakePoolSheetRepository) GetPoolSheetByID(_ context.Context, id uuid.UUID) (*pool.PoolSheetPoolRow, error) {
	if f.Err != nil {
		return nil, f.Err
	}

	for _, row := range f.scoped(pool.PoolSheetListFilter{}) {
		if row.ID == id {
			return &row, nil
		}
	}

	return nil, fmt.Errorf("select pool sheet %s: %w", id, errs.ErrNotFound)
}

func (f *FakePoolSheetRepository) ListPoolSheetsByIDs(_ context.Context, ids []uuid.UUID) ([]pool.PoolSheetPoolRow, error) {
	f.Reads.Pools++
	if f.Err != nil {
		return nil, f.Err
	}

	return f.scoped(pool.PoolSheetListFilter{IDs: ids}), nil
}

func (f *FakePoolSheetRepository) ListPoolSheetFencers(
	_ context.Context,
	poolIDs []uuid.UUID,
) ([]pool.PoolSheetFencerRow, error) {
	f.Reads.Fencers++
	if f.Err != nil {
		return nil, f.Err
	}

	var matched []pool.PoolSheetFencerRow
	for _, fencer := range f.Fencers {
		if slices.Contains(poolIDs, fencer.PoolID) {
			matched = append(matched, fencer)
		}
	}

	return matched, nil
}

func (f *FakePoolSheetRepository) ListPoolSheetBouts(
	_ context.Context,
	poolIDs []uuid.UUID,
) ([]pool.PoolSheetBoutRow, error) {
	f.Reads.Bouts++
	if f.Err != nil {
		return nil, f.Err
	}

	var matched []pool.PoolSheetBoutRow
	for _, bout := range f.Bouts {
		if slices.Contains(poolIDs, bout.PoolID) {
			matched = append(matched, bout)
		}
	}

	return matched, nil
}

// scoped lists the pools picked by event and ids, in sheet order.
func (f *FakePoolSheetRepository) scoped(filter pool.PoolSheetListFilter) []pool.PoolSheetPoolRow {
	var pools []pool.PoolSheetPoolRow
	for _, eventID := range slices.SortedFunc(maps.Keys(f.Events), func(a, b uuid.UUID) int {
		return strings.Compare(a.String(), b.String())
	}) {
		if filter.EventID != nil && eventID != *filter.EventID {
			continue
		}
		if filter.TournamentID != nil && f.Tournaments[eventID] != *filter.TournamentID {
			continue
		}
		for _, row := range f.Events[eventID] {
			if len(filter.IDs) == 0 || slices.Contains(filter.IDs, row.ID) {
				row.EventID = eventID
				pools = append(pools, row)
			}
		}
	}

	return pools
}

// matches approximates the SQL filters: q is a plain substring here, not a trigram match.
func (f *FakePoolSheetRepository) matches(row pool.PoolSheetPoolRow, filter pool.PoolSheetListFilter) bool {
	if filter.Number != nil && row.Number != *filter.Number {
		return false
	}
	if filter.Status != nil && row.Status() != *filter.Status {
		return false
	}

	has := func(match func(fencer pool.PoolSheetFencerRow) bool) bool {
		return slices.ContainsFunc(f.Fencers, func(fencer pool.PoolSheetFencerRow) bool {
			return fencer.PoolID == row.ID && match(fencer)
		})
	}
	contains := func(text, term string) bool {
		return strings.Contains(strings.ToLower(text), strings.ToLower(term))
	}

	if filter.Fencer != "" && !has(func(fencer pool.PoolSheetFencerRow) bool {
		return contains(fencer.FirstName+" "+fencer.LastName, filter.Fencer)
	}) {
		return false
	}
	if filter.Club != "" && !has(func(fencer pool.PoolSheetFencerRow) bool { return contains(fencer.Team, filter.Club) }) {
		return false
	}
	if filter.Q != "" {
		title := fmt.Sprintf("Pool %d", row.Number)
		if row.Strip != nil {
			title += " · " + *row.Strip
		}
		return contains(title, filter.Q) || has(func(fencer pool.PoolSheetFencerRow) bool {
			return contains(fencer.FirstName+" "+fencer.LastName, filter.Q) || contains(fencer.Team, filter.Q)
		})
	}

	return true
}

// sortSheetPools mirrors the SQL orders; the default keeps the fake's sheet order.
func sortSheetPools(pools []pool.PoolSheetPoolRow, sort pool.PoolSheetSort) {
	switch sort {
	case pool.PoolSheetSortStartTime:
		slices.SortStableFunc(pools, func(a, b pool.PoolSheetPoolRow) int {
			switch {
			case a.StartTime == nil && b.StartTime == nil:
				return a.Number - b.Number
			case a.StartTime == nil:
				return 1
			case b.StartTime == nil:
				return -1
			}
			return cmp.Or(a.StartTime.Compare(*b.StartTime), a.Number-b.Number)
		})
	case pool.PoolSheetSortStrip:
		slices.SortStableFunc(pools, func(a, b pool.PoolSheetPoolRow) int {
			switch {
			case a.Strip == nil && b.Strip == nil:
				return a.Number - b.Number
			case a.Strip == nil:
				return 1
			case b.Strip == nil:
				return -1
			}
			return cmp.Or(compareStrips(*a.Strip, *b.Strip), a.Number-b.Number)
		})
	}
}

// compareStrips orders "Strip 2" before "Strip 10": text prefix first, then the number.
func compareStrips(a, b string) int {
	split := func(strip string) (string, int) {
		prefix := strings.TrimRight(strip, "0123456789")
		n, _ := strconv.Atoi(strip[len(prefix):])
		return prefix, n
	}
	prefixA, numA := split(a)
	prefixB, numB := split(b)

	return cmp.Or(strings.Compare(prefixA, prefixB), numA-numB)
}

func (f *FakePoolSheetRepository) ListPoolSheetOptions(
	_ context.Context,
	filter pool.PoolSheetListFilter,
) (pool.PoolSheetOptionRows, error) {
	if f.Err != nil {
		return pool.PoolSheetOptionRows{}, f.Err
	}

	var options pool.PoolSheetOptionRows
	for _, row := range f.scoped(filter) {
		options.PoolNumbers = append(options.PoolNumbers, row.Number)
		for _, fencer := range f.Fencers {
			if fencer.PoolID != row.ID {
				continue
			}
			options.Fencers = append(options.Fencers, fencer.FirstName+" "+fencer.LastName)
			if fencer.Team != "" {
				options.Clubs = append(options.Clubs, fencer.Team)
			}
		}
	}
	for _, values := range []*[]string{&options.Fencers, &options.Clubs} {
		slices.Sort(*values)
		*values = slices.Compact(*values)
	}
	slices.Sort(options.PoolNumbers)
	options.PoolNumbers = slices.Compact(options.PoolNumbers)

	return options, nil
}
