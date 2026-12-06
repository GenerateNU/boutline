import { serverRequest } from "@/services/server-request";
import type { ListResponse } from "@/types/list-response";

import type { EventResult } from "../_types/event-result";

const RESULT_PAGE_SIZE = 20;

export function getEventResults(eventId: string) {
  return serverRequest<ListResponse<EventResult>>(
    `/events/${encodeURIComponent(eventId)}/results`,
    { params: { limit: RESULT_PAGE_SIZE, offset: 0 } },
  );
}
