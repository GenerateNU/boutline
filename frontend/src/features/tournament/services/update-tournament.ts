import type { Tournament } from "@/features/tournament/types/tournament";
import { apiRequest } from "@/services/api-request";

// An empty city, venue or sanctioning_authority clears it; a field left out stays as it is.
export interface TournamentUpdate {
  name?: string;
  start_time?: string;
  city?: string;
  venue?: string;
  sanctioning_authority?: string;
}

export function updateTournament(id: string, body: TournamentUpdate) {
  return apiRequest<Tournament>(`/tournaments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
