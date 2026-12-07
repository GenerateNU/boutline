import type { LocationListResult } from "@/features/location/types/location";
import { apiRequest } from "@/services/api-request";

const LOCATION_RESULT_LIMIT = 6;

function searchLocations(term: string) {
  const query = new URLSearchParams({ q: term, limit: String(LOCATION_RESULT_LIMIT) });

  return apiRequest<LocationListResult>(`/locations?${query}`);
}

export { LOCATION_RESULT_LIMIT, searchLocations };
