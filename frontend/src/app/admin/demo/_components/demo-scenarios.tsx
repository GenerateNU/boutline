"use client";

import { useState } from "react";

import { TextField } from "@/components/primitives/text-field";

import { useCreateDemoScenario } from "../_hooks/use-create-demo-scenario";
import { DemoScenarioId } from "../_types/demo-scenario";

import { DemoResultCard } from "./demo-result-card";
import { FreshScenarioCard } from "./fresh-scenario-card";
import { ScenarioCard } from "./scenario-card";

const DEFAULT_REFEREE_EMAIL = "jordan.lee@boutline.dev";

const SCENARIOS: { id: DemoScenarioId; title: string; description: string }[] = [
  {
    id: "created",
    title: "Not started",
    description: "Tournament created with 20 of 24 fencers checked in. Run check-in and seed the pools live.",
  },
  {
    id: "pools_started",
    title: "Pools underway",
    description: "Four pools of six with three bouts each fenced. Referee the next bout.",
  },
  {
    id: "pools_one_left",
    title: "Last pool bout",
    description: "One pool bout left. Referee it, then confirm the pool stage.",
  },
  {
    id: "de_started",
    title: "Tableau drawn",
    description: "Pools confirmed and the round of 16 under way. Referee a tableau bout.",
  },
  {
    id: "de_final",
    title: "Final to fence",
    description: "Everything fenced except the final.",
  },
];

export function DemoScenarios() {
  const [refereeEmail, setRefereeEmail] = useState(DEFAULT_REFEREE_EMAIL);
  const { pending, error, results, create } = useCreateDemoScenario();

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label="Referee email"
        type="email"
        value={refereeEmail}
        onChange={(change) => setRefereeEmail(change.target.value)}
        supportingText="This account is added as referee. Sign in with it on the referee phone."
      />
      <FreshScenarioCard />
      {SCENARIOS.map(({ id, title, description }) => (
        <ScenarioCard
          key={id}
          title={title}
          description={description}
          creating={pending === id}
          disabled={pending !== null}
          onCreate={() => create(id, refereeEmail)}
        />
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-dark">
          {error}
        </p>
      )}
      {results.map((result) => (
        <DemoResultCard key={result.tournament_id} result={result} />
      ))}
    </div>
  );
}
