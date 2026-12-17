import { apiRequest } from "@/services/api-request";
import type { CompetitorListResult } from "@/features/competitor/types/competitor";

export function searchCompetitors(tournamentId: string, limit: number, term: string): Promise<CompetitorListResult> {
  const query = new URLSearchParams({ limit: String(limit), q: term, tournament_id: tournamentId });
  return apiRequest<CompetitorListResult>(`/competitors?${query}`);
}
