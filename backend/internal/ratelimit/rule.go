// Package ratelimit counts requests per key in fixed windows and refuses the
// ones past a rule's limit.
package ratelimit

import "time"

// Rule allows Limit requests per Window. A zero Limit turns the rule off.
type Rule struct {
	Limit  int
	Window time.Duration
}

func (r Rule) off() bool {
	return r.Limit <= 0
}
