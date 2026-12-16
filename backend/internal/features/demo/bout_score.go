package demo

import "math/rand/v2"

const (
	// A fencer's edge per rank of strength, capped so upsets stay possible.
	edgePerRank  = 0.02
	maxFavourite = 0.9
)

// scoreBout decides a bout by strength, where a lower number is stronger. The winner
// ends on pointsToWin and the loser below it.
func scoreBout(rng *rand.Rand, strength1, strength2, pointsToWin int) (score1, score2 int) {
	favourite1 := strength1 < strength2
	gap := strength2 - strength1
	if !favourite1 {
		gap = -gap
	}

	favouriteWins := rng.Float64() < min(0.5+edgePerRank*float64(gap), maxFavourite)
	loserScore := rng.IntN(pointsToWin)
	if favourite1 == favouriteWins {
		return pointsToWin, loserScore
	}

	return loserScore, pointsToWin
}
