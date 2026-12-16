import { apiRequest } from "@/services/api-request";
import type { CompetitorBatchResult } from "@/types/competitor";

export function checkInCompetitors(tournamentId: string, ids: string[], checkedIn: boolean) {
  return apiRequest<CompetitorBatchResult>("/competitors/batch-check-in", {
    method: "POST",
    body: JSON.stringify({ tournamentId, ids, checkedIn }),
  });
}
