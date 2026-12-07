import { EventListResult, TournamentEvent } from "@/features/event/types/event";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";

// The backend's maximum page size.
const EVENT_FETCH_LIMIT = 100;

function listEventPage(tournamentId: string, offset: number): Promise<EventListResult> {
  const params = toSearchParams({ tournament_id: tournamentId, limit: EVENT_FETCH_LIMIT, offset });
  return apiRequest<EventListResult>(`/events?${params}`);
}

// The browser-side twin of getEvents: every event in the tournament.
export async function listEvents(tournamentId: string): Promise<TournamentEvent[]> {
  const first = await listEventPage(tournamentId, 0);
  const offsets = [];
  for (let offset = EVENT_FETCH_LIMIT; offset < first.total; offset += EVENT_FETCH_LIMIT) {
    offsets.push(offset);
  }
  const rest = await Promise.all(offsets.map((offset) => listEventPage(tournamentId, offset)));
  return [first, ...rest].flatMap((page) => page.data);
}
