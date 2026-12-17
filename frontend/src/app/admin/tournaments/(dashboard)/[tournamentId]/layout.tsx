import { notFound } from "next/navigation";

import { TabPageOnly } from "@/components/primitives/tab-page-only";
import { getEvents } from "@/features/event/services/get-events";
import { getTournament } from "@/features/tournament/services/get-tournament";
import { getTournamentRole } from "@/features/tournament/services/get-tournament-role";
import { formatEventDateRange } from "@/features/event/lib/event-schedule";

import { DashboardTabNav } from "@/features/tournament/components/dashboard-tab-nav";
import { DashboardHeader } from "@/features/tournament/components/dashboard-header";
import { DashboardBackground } from "@/features/tournament/components/dashboard-background";
import { PatternEdgeFade } from "@/features/tournament/components/pattern-edge-fade";
import { getUnfinishedBouts } from "@/features/tournament/services/get-unfinished-bouts";

export default async function TournamentDashboardLayout({
  children,
  params,
}: LayoutProps<"/admin/tournaments/[tournamentId]">) {
  const { tournamentId } = await params;
  const [tournament, role, events] = await Promise.all([
    getTournament(tournamentId),
    getTournamentRole(tournamentId),
    getEvents(tournamentId),
  ]);

  // Any staff role gets in; the backend still guards every write, so referees can look but not change.
  if (!tournament || role === null) {
    notFound();
  }
  const unfinishedBouts =
    role === "admin" && tournament.status === "active" ? await getUnfinishedBouts(tournamentId) : undefined;

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-x-clip">
      <TabPageOnly
        basePath={`/admin/tournaments/${tournamentId}`}
        fallback={<h1 className="sr-only">{tournament.name}</h1>}
      >
        <DashboardHeader
          tournament={tournament}
          dates={formatEventDateRange(events, tournament.start_time)}
          isAdmin={role === "admin"}
          hasEvents={events.length > 0}
          unfinishedBouts={unfinishedBouts}
        />
      </TabPageOnly>
      {/* An event draws its own tabs, so the tournament's row stays on its tab pages. */}
      <TabPageOnly basePath={`/admin/tournaments/${tournamentId}`}>
        <DashboardTabNav />
      </TabPageOnly>
      {/* The tab's pattern starts under the tabs and runs edge to edge to the bottom. */}
      <div className="relative isolate flex flex-1 flex-col">
        <DashboardBackground />
        <TabPageOnly basePath={`/admin/tournaments/${tournamentId}`}>
          <PatternEdgeFade />
        </TabPageOnly>
        <div className="mx-auto flex w-full max-w-mobile flex-1 flex-col gap-10 px-4 pb-20 lg:max-w-none lg:px-10">
          {children}
        </div>
      </div>
    </div>
  );
}
