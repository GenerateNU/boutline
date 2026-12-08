"use client";

import { Button } from "@/components/primitives/button";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { useDemoTournaments } from "@/features/demo/hooks/use-demo-tournaments";

interface RecentDemosListProps {
  open: boolean;
  onPick: (tournamentId: string) => void;
}

export function RecentDemosList({ open, onPick }: RecentDemosListProps) {
  const { demos, loading, error, retry } = useDemoTournaments(open);

  if (loading) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Loading demos</span>
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <Text className="text-destructive">Couldn&apos;t load your demos.</Text>
        <Button variant="outline" size="sm" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }

  if (demos.length === 0) {
    return <Text variant="muted">No demos yet.</Text>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {demos.map((demo) => (
        <li key={demo.tournament_id}>
          <Button
            variant={null}
            size={null}
            onClick={() => onPick(demo.tournament_id)}
            className="flex w-full touch-manipulation items-center justify-between gap-3 rounded-xl border border-outline p-4 text-left whitespace-normal transition-colors hover:bg-blue-lighter focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0 text-base font-semibold text-obsidian">{demo.name}</span>
            <span className="font-mono text-sm text-neutral-secondary">{demo.code}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
