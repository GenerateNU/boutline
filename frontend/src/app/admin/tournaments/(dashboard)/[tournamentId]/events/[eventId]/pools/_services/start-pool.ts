import { apiRequest } from "@/services/api-request";

export function startPool(id: string) {
  return apiRequest(`/pools/${encodeURIComponent(id)}/start`, { method: "POST" });
}
