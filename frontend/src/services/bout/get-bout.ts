import { apiRequest } from "@/services/api-request";
import type { Bout } from "@/types/bout";

export function getBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}`);
}
