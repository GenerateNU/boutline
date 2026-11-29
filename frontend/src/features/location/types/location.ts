// One place the geocoding proxy offered. The id is synthesized from the
// coordinates server-side, not a provider id, so it is a React key and nothing
// more — never store it.
interface LocationSuggestion {
  id: string;
  label: string;
  locality: string;
  state_code: string;
  state: string;
  country_code: string;
  latitude: number;
  longitude: number;
  result_type: string;
}

interface LocationListResult {
  data: LocationSuggestion[];
  limit: number;
}

// What a filter can rebuild from a URL: coordinates plus something readable.
// Deliberately narrower than LocationSuggestion, since locality, state_code and
// country_code are not in the query string and would only ever be undefined
// after a page load.
interface LocationPoint {
  label: string;
  latitude: number;
  longitude: number;
}

export type { LocationListResult, LocationPoint, LocationSuggestion };
