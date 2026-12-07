package scoring

import "boutline/internal/features/bout"

type OvertimeInput struct {
	ID string `path:"id" format:"uuid" doc:"Bout ID"`
}

type OvertimeOutput struct {
	Body bout.BoutResponse
}
