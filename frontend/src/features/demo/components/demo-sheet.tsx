"use client";

import { Button } from "@/components/primitives/button";
import { Sheet } from "@/components/primitives/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/primitives/tabs";
import { DemoTournamentPanel } from "@/features/demo/components/demo-tournament-panel";
import { NewDemoPanel } from "@/features/demo/components/new-demo-panel";
import { RecentDemosList } from "@/features/demo/components/recent-demos-list";
import { useDemoSheetState } from "@/features/demo/hooks/use-demo-sheet-state";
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
  const { query, hasThisDemo, activeTab, setTab, pickRecent } = useDemoSheetState(open, tournamentId);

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
