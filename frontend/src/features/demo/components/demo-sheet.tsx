"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Sheet } from "@/components/primitives/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/primitives/tabs";
import { DemoTournamentPanel } from "@/features/demo/components/demo-tournament-panel";
import { NewDemoPanel } from "@/features/demo/components/new-demo-panel";
import { RecentDemosList } from "@/features/demo/components/recent-demos-list";
import { useDemoTournament } from "@/features/demo/hooks/use-demo-tournament";
import { DemoTab } from "@/features/demo/types/demo-tab";

interface DemoSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tournamentId: string | null;
  onNavigate: (href: string) => void;
  onClose: () => void;
  onResetPosition: () => void;
}

export function DemoSheet({ open, onOpenChange, tournamentId, onNavigate, onClose, onResetPosition }: DemoSheetProps) {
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Demo tools" description="Create, inspect and reset demo tournaments.">
      <Tabs value={activeTab} onValueChange={(value) => setTab(value as DemoTab)}>
        <TabsList>
          {hasThisDemo && <TabsTrigger value="this">This demo</TabsTrigger>}
          <TabsTrigger value="new">New demo</TabsTrigger>
          <TabsTrigger value="recent">Your demos</TabsTrigger>
        </TabsList>
        <TabsContent value="this" className="pt-3">
          <DemoTournamentPanel query={query} onNavigate={onNavigate} onClose={onClose} />
        </TabsContent>
        <TabsContent value="new" className="pt-3">
          <NewDemoPanel onNavigate={onNavigate} />
        </TabsContent>
        <TabsContent value="recent" className="pt-3">
          <RecentDemosList open={open} onPick={pickRecent} />
        </TabsContent>
      </Tabs>
      <Button variant="text" size="sm" className="self-start" onClick={onResetPosition}>
        Reset button position
      </Button>
    </Sheet>
  );
}
