import { tournamentListParams } from "@/features/tournament/lib/tournament-list-params";
import { TournamentListFilters, TournamentListResult } from "@/features/tournament/types/tournament";
import { serverRequest } from "@/services/server-request";

// The caller passes the session token when it wants mine or the roles.
export function getTournaments(
  limit: number,
  offset: number,
  filters: TournamentListFilters = {},
  token?: string,
): Promise<TournamentListResult> {
  return serverRequest<TournamentListResult>("/tournaments", {
    params: tournamentListParams(limit, offset, filters),
    token,
  });
}
