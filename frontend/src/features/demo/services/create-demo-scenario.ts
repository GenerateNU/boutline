import { DemoScenarioId, DemoScenarioResult } from "@/features/demo/types/demo";
import { apiPost } from "@/services/api-request";

// A blank email is left out so the server uses its default referee.
export function createDemoScenario(scenario: DemoScenarioId, refereeEmail: string) {
  return apiPost<DemoScenarioResult>("/demo/scenarios", {
    scenario,
    referee_email: refereeEmail.trim() || undefined,
  });
}
