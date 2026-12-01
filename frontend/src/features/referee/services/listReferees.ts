import { RefereeFilters, RefereeResponse } from "@/features/referee/types/referee";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";
import { ListResponse } from "@/types/list-response";

// The browser-side twin of getReferees, for loading more referees after the first page.
export function listReferees(
  tournamentId: string,
  limit: number,
  offset: number,
  { query, email, pool }: RefereeFilters = {},
): Promise<ListResponse<RefereeResponse>> {
  const params = toSearchParams({ role: "referee", limit, offset, q: query, email, pool });
  return apiRequest<ListResponse<RefereeResponse>>(`/tournaments/${encodeURIComponent(tournamentId)}/users?${params}`);
}
