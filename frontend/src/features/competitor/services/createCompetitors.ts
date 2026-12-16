import { apiRequest } from "@/services/api-request";
import type { CompetitorCreateBody } from "@/features/competitor/services/createCompetitor";
import type { Competitor } from "@/types/competitor";

export interface CompetitorCreateBatchResult {
  created: Competitor[];
  failed: { index: number; message: string }[];
}

export function createCompetitors(tournamentId: string, competitors: CompetitorCreateBody[]) {
  return apiRequest<CompetitorCreateBatchResult>("/competitors/batch-create", {
    method: "POST",
    body: JSON.stringify({ tournamentId, competitors }),
  });
}
