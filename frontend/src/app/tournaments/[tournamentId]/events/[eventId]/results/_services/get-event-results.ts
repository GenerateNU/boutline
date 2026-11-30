import { serverRequest } from "@/services/server-request";
import type { EventResultListResponse, EventResultResponse } from "../_types/event-results-response";
import type { ResultFencer } from "../_types/result-fencer";
import { ratingLabel } from "./rating-label";

// The backend's maximum page size.
const RESULTS_FETCH_LIMIT = 100;

function toResultFencer(result: EventResultResponse): ResultFencer {
  return {
    id: result.competitor_id,
    firstName: result.first_name,
    lastName: result.last_name,
    club: result.club ?? "",
    rating: ratingLabel(result.rating, result.rating_year),
    place: result.place,
  };
}

function getResultsPage(eventId: string, offset: number): Promise<EventResultListResponse> {
  return serverRequest<EventResultListResponse>(`/events/${encodeURIComponent(eventId)}/results`, {
    params: { limit: RESULTS_FETCH_LIMIT, offset },
  });
}

export async function getEventResults(eventId: string): Promise<ResultFencer[]> {
  const first = await getResultsPage(eventId, 0);
  const offsets = [];
  for (let offset = RESULTS_FETCH_LIMIT; offset < first.total; offset += RESULTS_FETCH_LIMIT) {
    offsets.push(offset);
  }
  const rest = await Promise.all(offsets.map((offset) => getResultsPage(eventId, offset)));
  return [first, ...rest].flatMap((page) => page.data.map(toResultFencer));
}
