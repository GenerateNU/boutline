import { EventListResult, TournamentEvent } from "@/features/event/types/event";
import { getAllPages, PAGE_LIMIT } from "@/services/get-all-pages";
import { serverRequest } from "@/services/server-request";

// Every event in the tournament. The backend orders pages by creation time,
// not start time, so callers need all pages to build a day-by-day schedule.
export function getEvents(tournamentId: string): Promise<TournamentEvent[]> {
  return getAllPages((offset) =>
    serverRequest<EventListResult>("/events", {
      params: { tournament_id: tournamentId, limit: PAGE_LIMIT, offset },
    }),
  );
}
