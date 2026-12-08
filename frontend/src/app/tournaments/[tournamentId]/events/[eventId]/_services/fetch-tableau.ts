import { apiRequest } from "@/services/api-request";
import { Tableau } from "../_types/tableau";
import { TableauResponse } from "../_types/tableau-response";
import { toTableau } from "./to-tableau";

export async function fetchTableau(eventId: string, signal: AbortSignal): Promise<Tableau> {
  const response = await apiRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`, { signal });
  return toTableau(response);
}
