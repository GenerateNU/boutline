"use client";

import { useParams } from "next/navigation";

import { TabNav } from "@/components/primitives/tab-nav";
import { TABS, RESULTS_TAB } from "@/features/event/constants";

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
