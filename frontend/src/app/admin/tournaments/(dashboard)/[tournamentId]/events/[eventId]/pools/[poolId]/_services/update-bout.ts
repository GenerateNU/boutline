import { apiRequest } from "@/services/api-request";

interface BoutUpdate {
  competitor_1_id: string;
  competitor_2_id: string;
}

export function updateBout(id: string, body: BoutUpdate) {
  return apiRequest(`/bouts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
