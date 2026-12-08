"use client";

import { TextField } from "@/components/primitives/text-field";
import { ACCOUNT_STORAGE_PREFIX } from "@/features/auth/services/account-storage";
import { useCreateDemoScenario } from "@/features/demo/hooks/use-create-demo-scenario";
import { DEFAULT_REFEREE_EMAIL } from "@/features/demo/lib/demo-accounts";
import { DEMO_SCENARIOS } from "@/features/demo/lib/demo-scenarios";
import { useSessionStorage } from "@/lib/hooks/use-session-storage";

import { FreshScenarioCard } from "./fresh-scenario-card";
import { ScenarioCard } from "./scenario-card";

const REFEREE_EMAIL_KEY = `${ACCOUNT_STORAGE_PREFIX}demo-referee-email`;

interface NewDemoPanelProps {
  onNavigate: (href: string) => void;
}

export function NewDemoPanel({ onNavigate }: NewDemoPanelProps) {
  const [refereeEmail, setRefereeEmail] = useSessionStorage(REFEREE_EMAIL_KEY, DEFAULT_REFEREE_EMAIL);
  const { pending, error, create } = useCreateDemoScenario(onNavigate);

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label="Referee email"
        type="email"
        value={refereeEmail}
        onChange={(change) => setRefereeEmail(change.target.value)}
        supportingText="Use your own email to referee from your phone with the same account."
      />
      <FreshScenarioCard onNavigate={onNavigate} />
      {DEMO_SCENARIOS.map(({ id, title, description }) => (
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
    </div>
  );
}
