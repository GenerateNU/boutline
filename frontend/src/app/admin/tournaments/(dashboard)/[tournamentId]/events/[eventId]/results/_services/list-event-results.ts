import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";
import type { ListResponse } from "@/types/list-response";

import type { EventResult } from "../_types/event-result";

export function listEventResults(eventId: string, limit: number, offset: number) {
  const params = toSearchParams({ limit, offset });
  return apiRequest<ListResponse<EventResult>>(
    `/events/${encodeURIComponent(eventId)}/results?${params}`,
  );
}
