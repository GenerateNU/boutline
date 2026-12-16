"use client";

import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { DemoGuide } from "@/features/demo/components/demo-guide";
import { DemoJumpOptions } from "@/features/demo/components/demo-jump-options";
import { useDemoTournament } from "@/features/demo/hooks/use-demo-tournament";
import { storyShortcuts } from "@/features/demo/lib/demo-destination";
import { DEMO_STAGE_LABELS } from "@/features/demo/lib/demo-guides";

interface DemoTournamentPanelProps {
  query: ReturnType<typeof useDemoTournament>;
  onNavigate: (href: string) => void;
  onClose: () => void;
}

export function DemoTournamentPanel({ query: { state, status, retry }, onNavigate, onClose }: DemoTournamentPanelProps) {
  if (status === "loading") {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Loading demo</span>
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <Text className="text-destructive">Couldn&apos;t load this demo.</Text>
        <Button variant="outline" size="sm" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }

  if (!state) {
    return null;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Text as="h3" variant="title">
          {state.name}
        </Text>
        <Text variant="muted">{DEMO_STAGE_LABELS[state.stage]}</Text>
        <Text variant="body">
          Join code{" "}
          <span aria-label="Join code" className="font-mono font-semibold tracking-widest">
            {state.code}
          </span>
        </Text>
        <Text variant="muted">On the referee phone, sign in as {state.referee_email}</Text>
      </div>

      <ul className="flex flex-col gap-1">
        {storyShortcuts(state).map(({ label, href }) => (
          <li key={label}>
            <Link
              href={href}
              onClick={onClose}
              className="text-sm font-semibold text-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>

      <DemoGuide stage={state.stage} demo={state} />

      {state.can_reset && <DemoJumpOptions tournamentId={state.tournament_id} onNavigate={onNavigate} />}
    </div>
  );
}
