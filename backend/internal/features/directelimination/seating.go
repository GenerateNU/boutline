package directelimination

import "github.com/google/uuid"

// NextRoundPairing seats the next-round bout fed by the bout at slot of roundSize,
// given the winners decided so far in that round; the bool is false until both feeders are known.
func NextRoundPairing(
	seeds []uuid.UUID,
	roundSize, slot int,
	winners map[int]uuid.UUID,
) (TableauPairing, bool) {
	firstRound := roundSize == bracketSize(len(seeds))
	var order []int
	if firstRound {
		order = bracketOrder(roundSize)
	}

	// A first-round slot with one seed is a bye: that seed advances without a bout.
	advancer := func(feeder int) (uuid.UUID, bool) {
		if winner, ok := winners[feeder]; ok {
			return winner, true
		}
		if firstRound {
			top, bottom := order[2*feeder-2], order[2*feeder-1]
			if top <= len(seeds) && bottom > len(seeds) {
				return seeds[top-1], true
			}
		}

		return uuid.Nil, false
	}

	next := (slot + 1) / 2
	top, topOK := advancer(2*next - 1)
	bottom, bottomOK := advancer(2 * next)
	if !topOK || !bottomOK {
		return TableauPairing{}, false
	}

	return TableauPairing{Slot: next, Top: top, Bottom: bottom}, true
}
