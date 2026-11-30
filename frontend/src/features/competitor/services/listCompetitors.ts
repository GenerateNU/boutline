import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";
import type { CompetitorListResult } from "@/types/competitor";

export interface CompetitorQuery {
  tournamentId: string;
  eventId?: string;
  query?: string;
  team?: string;
  rating?: string;
  gender?: string;
  weapon?: string;
  ageCategory?: string;
}

// The browser-side twin of getCompetitors, for loading more rows after the first page.
export function listCompetitors(
  { tournamentId, eventId, query, team, rating, gender, weapon, ageCategory }: CompetitorQuery,
  limit: number,
  offset: number,
): Promise<CompetitorListResult> {
  const params = toSearchParams({
    tournament_id: tournamentId,
    limit,
    offset,
    eventId,
    q: query,
    team,
    rating,
    gender,
    weapon,
    ageCategory,
  });
  return apiRequest<CompetitorListResult>(`/competitors?${params}`);
}
