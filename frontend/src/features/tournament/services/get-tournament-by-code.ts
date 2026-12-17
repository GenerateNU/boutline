import { apiRequest } from "@/services/api-request";
import type { Tournament } from "@/features/tournament/types/tournament";

export function getTournamentByCode(code: string, signal: AbortSignal): Promise<Tournament> {
  return apiRequest<Tournament>(`/tournaments/code/${encodeURIComponent(code)}`, { signal });
}
