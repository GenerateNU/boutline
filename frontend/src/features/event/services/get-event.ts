import { TournamentEvent } from "@/features/event/types/event";
import { nullOnStatus } from "@/services/null-on-status";
import { serverRequest } from "@/services/server-request";

// The backend answers 404 for an unknown event and 422 for an id that isn't a UUID; both mean "no such event".
const NOT_FOUND_STATUSES = [404, 422];

export function getEvent(id: string, signal?: AbortSignal): Promise<TournamentEvent | null> {
  return nullOnStatus(
    () => serverRequest<TournamentEvent>(`/events/${encodeURIComponent(id)}`, { signal }),
    NOT_FOUND_STATUSES,
  );
}
