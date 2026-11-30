import { serverRequest } from "@/services/server-request";
import type { PoolStageResultListResponse, PoolStageResultResponse } from "../_types/pool-stage-results-response";
import type { QualifyingFencer } from "../_types/qualifying-results";
import { ratingLabel } from "./rating-label";

// The backend's maximum page size.
const RESULTS_FETCH_LIMIT = 100;

function toQualifyingFencer(result: PoolStageResultResponse): QualifyingFencer {
  return {
    id: result.competitor_id,
    firstName: result.first_name,
    lastName: result.last_name,
    club: result.club ?? "",
    rating: ratingLabel(result.rating, result.rating_year),
    place: result.place,
    pool: result.pool_number,
    strip: result.strip,
    status: result.status,
  };
}

function getResultsPage(eventId: string, offset: number): Promise<PoolStageResultListResponse> {
  return serverRequest<PoolStageResultListResponse>(`/events/${encodeURIComponent(eventId)}/pool-stage-results`, {
    params: { limit: RESULTS_FETCH_LIMIT, offset },
  });
}

export async function getPoolStageResults(eventId: string): Promise<QualifyingFencer[]> {
  const first = await getResultsPage(eventId, 0);
  const offsets = [];
  for (let offset = RESULTS_FETCH_LIMIT; offset < first.total; offset += RESULTS_FETCH_LIMIT) {
    offsets.push(offset);
  }
  const rest = await Promise.all(offsets.map((offset) => getResultsPage(eventId, offset)));
  return [first, ...rest].flatMap((page) => page.data.map(toQualifyingFencer));
}
