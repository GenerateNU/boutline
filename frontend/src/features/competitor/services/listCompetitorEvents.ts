import { TournamentEvent } from "@/features/event/types/event";
import { apiRequest } from "@/services/api-request";

// Every event the competitor's fencer is entered in within its tournament, earliest first.
export async function listCompetitorEvents(competitorId: string): Promise<TournamentEvent[]> {
  const { data } = await apiRequest<{ data: TournamentEvent[] }>(
    `/competitors/${encodeURIComponent(competitorId)}/events`,
  );
  return data;
}
