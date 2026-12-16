"use client";

import { useParams } from "next/navigation";

import { TabNav } from "@/components/primitives/tab-nav";

const TABS = [
  { label: "Pools", segment: "pooling" },
  { label: "Tableau", segment: "tableau" },
  { label: "Fencers", segment: "fencers" },
];
const RESULTS_TAB = { label: "Results", segment: "results" };

interface EventTabNavProps {
  showResults?: boolean;
}

// Reads the ids from the URL so the loading screen, which receives no params, can render it too.
// Results lists tableau placements, so it is shown only once the tableau has begun.
export function EventTabNav({ showResults = false }: EventTabNavProps) {
  const { tournamentId, eventId } = useParams<{ tournamentId: string; eventId: string }>();

  return (
    <TabNav
      label="Event sections"
      basePath={`/tournaments/${tournamentId}/events/${eventId}`}
      tabs={showResults ? [...TABS, RESULTS_TAB] : TABS}
    />
  );
}
