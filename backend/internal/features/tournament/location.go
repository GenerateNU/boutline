package tournament

import (
	"encoding/json"
	"reflect"

	"github.com/danielgtaylor/huma/v2"
)

type LocationBody struct {
	Latitude    float64 `json:"latitude" minimum:"-90" maximum:"90"`
	Longitude   float64 `json:"longitude" minimum:"-180" maximum:"180"`
	City        string  `json:"city,omitempty" maxLength:"120"`
	StateCode   string  `json:"state_code,omitempty" pattern:"^[A-Z]{2}$"`
	CountryCode string  `json:"country_code,omitempty" pattern:"^[A-Za-z]{2}$"`
}

// OptionalLocation separates an omitted location field (leave unchanged) from
// an explicit JSON null (clear it), which a plain *LocationBody can't do.
type OptionalLocation struct {
	Present bool
	Value   *LocationBody
}

func (o *OptionalLocation) UnmarshalJSON(data []byte) error {
	o.Present = true

	if string(data) == "null" {
		o.Value = nil
		return nil
	}

	var value LocationBody
	if err := json.Unmarshal(data, &value); err != nil {
		return err
	}
	o.Value = &value

	return nil
}

// Schema delegates to LocationBody's own generated schema. No nullable:"true"
// here: huma panics when a nullable $ref object field is registered that way,
// and an explicit null validates fine against a non-required property anyway.
func (OptionalLocation) Schema(r huma.Registry) *huma.Schema {
	return r.Schema(reflect.TypeFor[LocationBody](), true, "TournamentLocation")
}
