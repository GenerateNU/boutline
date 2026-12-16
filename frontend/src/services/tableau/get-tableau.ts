import { serverRequest } from "@/services/server-request";
import type { Tableau } from "@/types/tableau";
import type { TableauResponse } from "@/types/tableau-response";
import { toTableau } from "@/lib/tableau/to-tableau";

export async function getTableau(eventId: string): Promise<Tableau> {
  return toTableau(await serverRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`));
}
