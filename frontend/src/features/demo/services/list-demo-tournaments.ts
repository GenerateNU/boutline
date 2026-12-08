import { DemoTournamentList } from "@/features/demo/types/demo";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";

export function listDemoTournaments(limit: number, signal?: AbortSignal) {
  return apiRequest<DemoTournamentList>(`/demo/tournaments?${toSearchParams({ limit })}`, { signal });
}
