import { DemoScenarioId, DemoScenarioResult } from "@/features/demo/types/demo";
import { apiRequest } from "@/services/api-request";

export function resetDemoTournament(id: string, scenario: DemoScenarioId) {
  return apiRequest<DemoScenarioResult>(`/demo/tournaments/${encodeURIComponent(id)}/scenario`, {
    method: "PUT",
    body: JSON.stringify({ scenario }),
  });
}
