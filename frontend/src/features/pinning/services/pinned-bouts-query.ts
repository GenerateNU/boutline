import { toTableau } from "@/features/tableau/lib/to-tableau";
import { Tableau } from "@/features/tableau/types/tableau";
import { TableauListResponse } from "@/features/tableau/types/tableau-response";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";

// One request for every pinned event; the backend caps event_ids at 100, the same cap as the pin limit.
// An event the viewer can no longer see or that was deleted has no entry.
async function fetchPinnedTableaus(eventIds: string[], signal?: AbortSignal): Promise<Record<string, Tableau>> {
  if (eventIds.length === 0) {
    return {};
  }
  const params = toSearchParams({ event_ids: eventIds.join(",") });
  const { data } = await apiRequest<TableauListResponse>(`/tableaus?${params}`, { signal });
  return Object.fromEntries(data.map((entry) => [entry.event_id, toTableau(entry)]));
}

export { fetchPinnedTableaus };
