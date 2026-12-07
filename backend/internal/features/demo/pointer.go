package demo

func ptr[T any](v T) *T { return &v }
