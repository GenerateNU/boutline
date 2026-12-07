import { getAllPages, PAGE_LIMIT } from "@/services/get-all-pages";
import { serverRequest } from "@/services/server-request";
import type { ListResponse } from "@/types/list-response";

import type { EventResult } from "../_types/event-result";

export function getEventResults(eventId: string): Promise<EventResult[]> {
  return getAllPages((offset) =>
    serverRequest<ListResponse<EventResult>>(
      `/events/${encodeURIComponent(eventId)}/results`,
      { params: { limit: PAGE_LIMIT, offset } },
    ),
  );
}
