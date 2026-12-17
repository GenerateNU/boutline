import { apiRequest } from "@/services/api-request";

export function deleteBout(id: string) {
  return apiRequest(`/bouts/${encodeURIComponent(id)}`, { method: "DELETE" });
}
