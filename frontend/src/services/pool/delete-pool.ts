import { apiRequest } from "@/services/api-request";

export function deletePool(id: string) {
  return apiRequest(`/pools/${encodeURIComponent(id)}`, { method: "DELETE" });
}
