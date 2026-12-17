import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";
import type { CompetitorListResult } from "@/features/competitor/types/competitor";

export interface CompetitorFilters {
  eventId?: string;
  query?: string;
  team?: string;
  exactTeam?: "true";
  rating?: string;
  gender?: string;
  birthdate?: string;
  division?: string;
  checkedIn?: string;
  weapon?: string;
  ageCategory?: string;
}

export interface CompetitorQuery extends CompetitorFilters {
  tournamentId: string;
}

// The browser-side twin of getCompetitors, for loading more rows after the first page.
export function listCompetitors(
  { tournamentId, query, ...filters }: CompetitorQuery,
  limit: number,
  offset: number,
): Promise<CompetitorListResult> {
  const params = toSearchParams({ tournament_id: tournamentId, limit, offset, q: query, ...filters });
  return apiRequest<CompetitorListResult>(`/competitors?${params}`);
}
