import { apiRequest } from "@/services/api-request";

// The browser counterpart of getTableauDrawn.
export async function checkTableauDrawn(eventId: string): Promise<boolean> {
  const { rounds } = await apiRequest<{ rounds: unknown[] }>(`/events/${encodeURIComponent(eventId)}/tableau`);
  return rounds.length > 0;
}
