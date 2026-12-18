import { apiRequest } from "@/services/api-request";
import { ScoringHistoryEntry, ScoringHistoryResponse } from "@/features/scoring/types/scoring";

export async function fetchScoreHistory(boutId: string, signal?: AbortSignal): Promise<ScoringHistoryEntry[]> {
  const { data } = await apiRequest<ScoringHistoryResponse>(`/scoring/match/${boutId}/history`, { signal });
  return data;
}
