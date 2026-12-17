"use client";

import { useParams } from "next/navigation";

import { TabNav } from "@/components/primitives/tab-nav";
import { SECTION_TABS } from "@/features/tournament/constants";

// Reads the id from the URL so the loading screen, which receives no params, can render it too.
export function TournamentTabNav() {
  const { tournamentId } = useParams<{ tournamentId: string }>();

  return <TabNav label="Tournament sections" basePath={`/tournaments/${tournamentId}`} tabs={SECTION_TABS} />;
}
