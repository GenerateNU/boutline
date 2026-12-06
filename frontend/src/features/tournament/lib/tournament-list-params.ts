import { dayRange } from "@/features/tournament/lib/day-range";
import { TournamentListFilters } from "@/features/tournament/types/tournament";
import { QueryParams } from "@/services/query-params";

// The /tournaments query shared by the server fetch and the browser's load-more.
export function tournamentListParams(
  limit: number,
  offset: number,
  {
    query,
    status,
    visibility,
    date,
    timeZone,
    club,
    country,
    state,
    near,
    radiusMi,
    mine,
  }: TournamentListFilters,
): QueryParams {
  const range = date ? dayRange(date, timeZone) : undefined;

  return {
    limit,
    offset,
    q: query,
    status,
    visibility,
    club,
    country,
    state,
    near,
    radius_mi: radiusMi,
    mine: mine ? "true" : undefined,
    start_from: range?.from.toISOString(),
    start_to: range?.to.toISOString(),
  };
}
