"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { ConfirmSleeve } from "@/components/primitives/confirm-sleeve";
import { Text } from "@/components/primitives/text";
import { DEMO_SCENARIOS } from "@/features/demo/lib/demo-scenarios";
import { useResetDemoTournament } from "@/features/demo/hooks/use-reset-demo-tournament";
import { DemoScenarioId } from "@/features/demo/types/demo";

interface DemoJumpOptionsProps {
  tournamentId: string;
  onNavigate: (href: string) => void;
}

// Each jump replaces the event, so it takes a second tap.
export function DemoJumpOptions({ tournamentId, onNavigate }: DemoJumpOptionsProps) {
  const { pending, error, reset } = useResetDemoTournament(tournamentId, onNavigate);
  const [armed, setArmed] = useState<DemoScenarioId | null>(null);

  function tap(id: DemoScenarioId) {
    if (armed === id) {
      setArmed(null);
      reset(id);
      return;
    }
    setArmed(id);
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {DEMO_SCENARIOS.map(({ id, title }) => (
          <li key={id}>
            <Button
              variant={null}
              size={null}
              disabled={pending !== null}
              onClick={() => tap(id)}
              className="relative flex w-full touch-manipulation items-center justify-start gap-3 overflow-hidden rounded-xl border border-outline p-4 text-left whitespace-normal transition-colors hover:bg-blue-lighter focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <span aria-hidden={armed === id} className="text-base font-semibold text-obsidian">
                {pending === id ? "Resetting…" : `Jump to: ${title}`}
              </span>
              <ConfirmSleeve
                armed={armed === id}
                title="Tap again to reset"
                detail="Replaces this event's fencers, pools, bouts and scores."
              />
            </Button>
          </li>
        ))}
      </ul>
      {error && (
        <Text role="alert" className="text-destructive">
          {error}
        </Text>
      )}
    </div>
  );
}
