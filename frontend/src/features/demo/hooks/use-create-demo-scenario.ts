import { useRef, useState } from "react";

import { scenarioDestination } from "@/lib/demo/demo-destination";
import { createDemoScenario } from "@/services/demo/create-demo-scenario";
import { DemoScenarioId } from "@/types/demo";
import { errorMessage } from "@/lib/error-message";

export function useCreateDemoScenario(onNavigate: (href: string) => void) {
  const [pending, setPending] = useState<DemoScenarioId | null>(null);
  const [error, setError] = useState<string | null>(null);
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
      onNavigate(scenarioDestination(result));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  return { pending, error, create };
}
