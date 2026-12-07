import { apiPost } from "@/services/api-request";

export function updateTournamentStatus(tournamentId: string, action: "start" | "complete"): Promise<unknown> {
  return apiPost(`/tournaments/${encodeURIComponent(tournamentId)}/${action}`);
}
