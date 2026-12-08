import { apiPost } from "@/services/api-request";

import { DemoScenarioId, DemoScenarioResult } from "../_types/demo-scenario";

// A blank email is left out so the server uses its default referee.
export function createDemoScenario(scenario: DemoScenarioId, refereeEmail: string) {
  return apiPost<DemoScenarioResult>("/demo/scenarios", {
    scenario,
    referee_email: refereeEmail.trim() || undefined,
  });
}
