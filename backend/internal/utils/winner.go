package utils

import "github.com/google/uuid"

// WinnerID returns the higher scorer, or the fencer with advantage (overtime priority) on a tie.
func WinnerID(c1, c2 uuid.UUID, s1, s2 int, advantage *uuid.UUID) *uuid.UUID {
	switch {
	case s1 > s2:
		return &c1
	case s2 > s1:
		return &c2
	default:
		return advantage
	}
}
