package demo

import "boutline/internal/features/bout"

// poolFocus is the next pool bout to fence: pool bouts are played slot by slot across the pools.
func poolFocus(plan ScenarioPlan, played int) Focus {
	next := plan.Bouts[(played%poolCount)*boutsPerPool+played/poolCount]
	return Focus{PoolID: next.PoolID, BoutID: &next.ID}
}

// tableauFocus is the first tableau bout still to fence, in round order.
func tableauFocus(bouts []bout.Bout) Focus {
	for _, b := range bouts {
		if b.Status == bout.BoutStatusUpcoming {
			return Focus{BoutID: &b.ID}
		}
	}

	return Focus{}
}
