import { serverRequest } from "@/services/server-request";
import type { Tableau } from "../_types/tableau";
import type { TableauResponse } from "../_types/tableau-response";
import { toTableau } from "./to-tableau";

export async function getTableau(eventId: string): Promise<Tableau> {
  return toTableau(await serverRequest<TableauResponse>(`/events/${encodeURIComponent(eventId)}/tableau`));
}
