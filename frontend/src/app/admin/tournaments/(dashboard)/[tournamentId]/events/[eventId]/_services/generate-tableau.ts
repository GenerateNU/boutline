import { apiRequest } from "@/services/api-request";

export function generateTableau(directEliminationId: string, advancePercent: number): Promise<unknown> {
  return apiRequest(`/direct-eliminations/${encodeURIComponent(directEliminationId)}/generate`, {
    method: "POST",
    body: JSON.stringify({ advance_percent: advancePercent }),
  });
}
