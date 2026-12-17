import { DemoTournamentState } from "@/features/demo/types/demo";
import { apiRequest } from "@/services/api-request";
import { nullOnStatus } from "@/services/null-on-status";

// 404 is not a demo or not staff; 403 is signed out. Both mean "no demo here".
const ABSENT_STATUSES = [403, 404];

export function getDemoTournament(id: string, signal?: AbortSignal): Promise<DemoTournamentState | null> {
  return nullOnStatus(
    () => apiRequest<DemoTournamentState>(`/demo/tournaments/${encodeURIComponent(id)}`, { signal }),
    ABSENT_STATUSES,
  );
}
