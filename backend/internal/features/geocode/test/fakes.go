package test

import (
	"context"

	"boutline/internal/features/geocode"
)

// FakeGeocoder stands in for the provider. Err wins when set, so a test can
// exercise the unavailable path without a server.
type FakeGeocoder struct {
	Suggestions []geocode.Suggestion
	Err         error
	LastQuery   geocode.Query
}

func NewFakeGeocoder(suggestions ...geocode.Suggestion) *FakeGeocoder {
	return &FakeGeocoder{Suggestions: suggestions}
}

func (f *FakeGeocoder) Suggest(_ context.Context, query geocode.Query) ([]geocode.Suggestion, error) {
	f.LastQuery = query
	if f.Err != nil {
		return nil, f.Err
	}

	if query.Limit < len(f.Suggestions) {
		return f.Suggestions[:query.Limit], nil
	}

	return f.Suggestions, nil
}
