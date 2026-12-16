import { apiRequest } from "@/services/api-request";

export function endPool(id: string) {
  return apiRequest(`/pools/${encodeURIComponent(id)}/end`, { method: "POST" });
}
