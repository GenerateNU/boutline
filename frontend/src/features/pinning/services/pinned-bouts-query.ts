import { toTableau } from "@/app/tournaments/[tournamentId]/events/[eventId]/_services/to-tableau";
import { Tableau } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";
import { TableauResponse } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau-response";
import { apiRequest } from "@/services/api-request";

// No endpoint returns tableau bouts by id, so each pinned bout's event tableau is loaded whole.
async function fetchPinnedTableaus(eventIds: string[], signal?: AbortSignal): Promise<Record<string, Tableau>> {
  const tableaus = await Promise.all(
    eventIds.map(async (eventId) =>
      toTableau(await apiRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`, { signal })),
    ),
  );
  return Object.fromEntries(eventIds.map((eventId, index) => [eventId, tableaus[index]]));
}

export { fetchPinnedTableaus };
