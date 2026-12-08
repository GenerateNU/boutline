import type { Tournament } from "@/features/tournament/types/tournament";
import { apiPost } from "@/services/api-request";

export function updateTournamentStatus(tournamentId: string, action: "start" | "complete") {
  return apiPost<Tournament>(`/tournaments/${encodeURIComponent(tournamentId)}/${action}`);
}
