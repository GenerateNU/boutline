import { Tournament } from "@/features/tournament/types/tournament";
import { nullOnStatus } from "@/services/null-on-status";
import { serverRequest } from "@/services/server-request";

export function getTournament(id: string): Promise<Tournament | null> {
  return nullOnStatus(() => serverRequest<Tournament>(`/tournaments/${encodeURIComponent(id)}`), [404]);
}
