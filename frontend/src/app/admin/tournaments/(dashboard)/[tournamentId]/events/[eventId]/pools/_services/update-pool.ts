import { apiRequest } from "@/services/api-request";

interface PoolUpdate {
  number: number;
  strip: string;
  fencers?: string[];
}

export function updatePool(id: string, body: PoolUpdate) {
  return apiRequest(`/pools/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
