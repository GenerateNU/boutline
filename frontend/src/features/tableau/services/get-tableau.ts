import { serverRequest } from "@/services/server-request";
import type { Tableau } from "@/features/tableau/types/tableau";
import type { TableauResponse } from "@/features/tableau/types/tableau-response";
import { toTableau } from "@/features/tableau/lib/to-tableau";

export async function getTableau(eventId: string): Promise<Tableau> {
  return toTableau(await serverRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`));
}
