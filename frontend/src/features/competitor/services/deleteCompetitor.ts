import { apiRequest } from "@/services/api-request";

export function deleteCompetitor(id: string) {
  return apiRequest(`/competitors/${encodeURIComponent(id)}`, { method: "DELETE" });
}
