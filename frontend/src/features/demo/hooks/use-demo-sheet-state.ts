import { useState } from "react";

import { useDemoTournament } from "@/features/demo/hooks/use-demo-tournament";
import { DemoTab } from "@/features/demo/types/demo-tab";

export function useDemoSheetState(open: boolean, tournamentId: string | null) {
  const [selectedId, setSelectedId] = useState(tournamentId);
  const [tab, setTab] = useState<DemoTab | null>(null);
  const [synced, setSynced] = useState({ open, tournamentId });

  // Each open (or route change) starts from the URL's demo and its default tab.
  if (synced.open !== open || synced.tournamentId !== tournamentId) {
    setSynced({ open, tournamentId });
    setSelectedId(tournamentId);
    setTab(null);
  }

  const query = useDemoTournament(selectedId, open);
  const hasThisDemo = selectedId !== null && query.status !== "absent";
  const chosen = tab ?? "this";
  const activeTab: DemoTab = chosen === "this" && !hasThisDemo ? "new" : chosen;

  function pickRecent(id: string) {
    setSelectedId(id);
    setTab("this");
  }

  return { query, hasThisDemo, activeTab, setTab, pickRecent };
}
