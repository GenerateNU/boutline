import { apiRequest } from "@/services/api-request";

export function deleteEvent(eventId: string): Promise<unknown> {
  return apiRequest(`/events/${encodeURIComponent(eventId)}`, { method: "DELETE" });
}
