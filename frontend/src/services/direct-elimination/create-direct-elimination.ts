import { apiPost } from "@/services/api-request";
import { DirectElimination } from "@/types/direct-elimination";

export function createDirectElimination(eventId: string): Promise<DirectElimination> {
  return apiPost<DirectElimination>("/direct-eliminations", { event_id: eventId });
}
