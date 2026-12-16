interface LocationSuggestion {
  // Server stores nothing, id is not meaningful to it. Only used as a key for lookups in React.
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

interface LocationPoint {
  label: string;
  latitude: number;
  longitude: number;
}

export type { LocationListResult, LocationPoint, LocationSuggestion };
