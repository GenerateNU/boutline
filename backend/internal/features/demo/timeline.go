package demo

import "time"

const (
	boutDuration = timeLimitSeconds * time.Second
	boutGap      = time.Minute
	lastBoutAgo  = 5 * time.Minute
)

// timeline hands out back-to-back bout slots, laid out so the last played bout
// ends lastBoutAgo before now.
type timeline struct {
	cursor time.Time
}

func newTimeline(now time.Time, played int) *timeline {
	span := time.Duration(played) * (boutDuration + boutGap)
	return &timeline{cursor: now.Add(-lastBoutAgo - span + boutGap)}
}

// start is when the first bout begins; call it before any slot is taken.
func (t *timeline) start() time.Time {
	return t.cursor
}

func (t *timeline) next() (start, end time.Time) {
	start = t.cursor
	end = start.Add(boutDuration)
	t.cursor = end.Add(boutGap)

	return start, end
}

// between is the moment halfway through the gap after the last bout.
func (t *timeline) between() time.Time {
	return t.cursor.Add(-boutGap / 2)
}
