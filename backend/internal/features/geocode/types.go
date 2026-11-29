package geocode

type LocationResponse struct {
	ID          string  `json:"id" doc:"Key for this suggestion, stable only within a response. Not a provider id and not storable"`
	Label       string  `json:"label" doc:"Single-line display form, e.g. \"Roxbury Crossing, Boston, MA 02120, United States of America\""`
	Locality    string  `json:"locality" doc:"The provider's city name, which an organiser may override with their own label"`
	StateCode   string  `json:"state_code" doc:"USPS code where the provider had one; empty outside the US"`
	State       string  `json:"state"`
	CountryCode string  `json:"country_code" doc:"ISO 3166-1 alpha-2, lowercase as the provider returns it"`
	Latitude    float64 `json:"latitude"`
	Longitude   float64 `json:"longitude"`
	ResultType  string  `json:"result_type" doc:"What kind of place this is, e.g. city, suburb, street, amenity"`
}

type LocationListInput struct {
	Query string `query:"q" required:"true" minLength:"3" maxLength:"120" doc:"What to search for; at least 3 characters, since one request is one billed credit"`
	Limit int    `query:"limit" default:"5" minimum:"1" maximum:"10"`
}

// No Total or Offset, unlike the other list bodies here: the provider has no
// stable total and no offset paging, so both would be fabrications. The clamped
// Limit is what keeps the list bounded.
type LocationListBody struct {
	Data  []LocationResponse `json:"data"`
	Limit int                `json:"limit"`
}

type LocationListOutput struct {
	Body LocationListBody
}
