"use client";

import { useRef, useState } from "react";

import { scenarioDestination } from "@/features/demo/lib/demo-destination";
import { resetDemoTournament } from "@/features/demo/services/reset-demo-tournament";
import { DemoScenarioId } from "@/features/demo/types/demo";
import { errorMessage } from "@/utils/error-message";

export function useResetDemoTournament(tournamentId: string, onNavigate: (href: string) => void) {
  const inFlight = useRef(false);
  const [pending, setPending] = useState<DemoScenarioId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reset(scenario: DemoScenarioId) {
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    setPending(scenario);
    setError(null);
    try {
      const result = await resetDemoTournament(tournamentId, scenario);
      onNavigate(scenarioDestination(result));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  return { pending, error, reset };
}
