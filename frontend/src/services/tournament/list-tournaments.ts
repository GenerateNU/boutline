import { tournamentListParams } from "@/lib/tournament/tournament-list-params";
import { TournamentListFilters, TournamentListResult } from "@/types/tournament";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";

// The browser-side twin of getTournaments, for loading more cards after the first page.
// The /api proxy adds the session, which `mine` needs.
export function listTournaments(
  limit: number,
  offset: number,
  filters: TournamentListFilters,
): Promise<TournamentListResult> {
  return apiRequest<TournamentListResult>(`/tournaments?${toSearchParams(tournamentListParams(limit, offset, filters))}`);
}
