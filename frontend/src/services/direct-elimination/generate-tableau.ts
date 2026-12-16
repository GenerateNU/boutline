import { apiPost } from "@/services/api-request";

export function generateTableau(directEliminationId: string, advancePercent: number): Promise<unknown> {
  return apiPost(`/direct-eliminations/${encodeURIComponent(directEliminationId)}/generate`, {
    advance_percent: advancePercent,
  });
}
