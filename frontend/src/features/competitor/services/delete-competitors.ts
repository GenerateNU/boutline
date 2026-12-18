import { apiRequest } from "@/services/api-request";
import type { CompetitorBatchResult } from "@/features/competitor/types/competitor";

export function deleteCompetitors(tournamentId: string, ids: string[]) {
  return apiRequest<CompetitorBatchResult>("/competitors/batch-delete", {
    method: "POST",
    body: JSON.stringify({ tournamentId, ids }),
  });
}
