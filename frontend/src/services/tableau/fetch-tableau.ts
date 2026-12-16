import { apiRequest } from "@/services/api-request";
import { Tableau } from "@/types/tableau";
import { TableauResponse } from "@/types/tableau-response";
import { toTableau } from "@/lib/tableau/to-tableau";

export async function fetchTableau(eventId: string, signal: AbortSignal): Promise<Tableau> {
  const response = await apiRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`, { signal });
  return toTableau(response);
}
