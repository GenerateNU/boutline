import { apiRequest } from "@/services/api-request";
import type { CompetitorListResult } from "@/types/competitor";

export interface CompetitorFilters {
  eventId?: string;
  query?: string;
  team?: string;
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
  const params = new URLSearchParams({ tournament_id: tournamentId, limit: `${limit}`, offset: `${offset}` });
  for (const [key, value] of Object.entries({ q: query, ...filters })) {
    if (value) {
      params.set(key, value);
    }
  }
  return apiRequest<CompetitorListResult>(`/competitors?${params}`);
}
