import { apiRequest } from "@/services/api-request";
import type { ScoringHistoryEntry, ScoringHistoryResponse } from "@/features/scoring/types/scoring";

export async function getBoutHistory(boutId: string): Promise<ScoringHistoryEntry[]> {
  const { data } = await apiRequest<ScoringHistoryResponse>(`/scoring/match/${boutId}/history`);
  return data;
}
