import { apiRequest } from "@/services/api-request";
import type { CompetitorCreateBody } from "@/features/competitor/services/create-competitor";
import type { Competitor } from "@/features/competitor/types/competitor";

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
