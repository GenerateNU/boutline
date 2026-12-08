import { DemoTournamentState } from "@/features/demo/types/demo";
import { ApiError, apiRequest } from "@/services/api-request";

// 404 is not a demo or not staff; 403 is signed out. Both mean "no demo here".
const ABSENT_STATUSES = [403, 404];

export async function getDemoTournament(id: string, signal?: AbortSignal): Promise<DemoTournamentState | null> {
  try {
    return await apiRequest<DemoTournamentState>(`/demo/tournaments/${encodeURIComponent(id)}`, { signal });
  } catch (err) {
    if (err instanceof ApiError && ABSENT_STATUSES.includes(err.status)) {
      return null;
    }
    throw err;
  }
}
