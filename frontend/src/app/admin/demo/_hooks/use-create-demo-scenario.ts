import { useRef, useState } from "react";

import { errorMessage } from "@/utils/error-message";

import { createDemoScenario } from "../_services/create-demo-scenario";
import { DemoScenarioId, DemoScenarioResult } from "../_types/demo-scenario";

// Creates scenarios one at a time; newest result first so a presenter can stack several.
export function useCreateDemoScenario() {
  const [pending, setPending] = useState<DemoScenarioId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<DemoScenarioResult[]>([]);
  // State updates too late to stop a double click in the same tick.
  const inFlight = useRef(false);

  async function create(scenario: DemoScenarioId, refereeEmail: string) {
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    setPending(scenario);
    setError(null);
    try {
      const result = await createDemoScenario(scenario, refereeEmail);
      setResults((current) => [result, ...current]);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  return { pending, error, results, create };
}
