import { apiRequest } from "@/services/api-request";
import { Tableau } from "@/features/tableau/types/tableau";
import { TableauResponse } from "@/features/tableau/types/tableau-response";
import { toTableau } from "@/features/tableau/lib/to-tableau";

export async function fetchTableau(eventId: string, signal: AbortSignal): Promise<Tableau> {
  const response = await apiRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`, { signal });
  return toTableau(response);
}
