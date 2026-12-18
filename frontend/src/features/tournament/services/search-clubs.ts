import { apiRequest } from "@/services/api-request";
import type { TeamListResult } from "@/features/competitor/types/competitor";

export function searchClubs(limit: number, term: string): Promise<TeamListResult> {
  const query = new URLSearchParams({ limit: String(limit), q: term });
  return apiRequest<TeamListResult>(`/clubs?${query}`);
}
