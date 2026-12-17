import { notFound } from "next/navigation";

import { TabPageOnly } from "@/components/primitives/tab-page-only";
import { getCompetitors } from "@/features/competitor/services/get-competitors";
import { getEvent } from "@/features/event/services/get-event";

import { PatternEdgeFade } from "@/features/tournament/components/pattern-edge-fade";
import { EventDashboardHeader } from "@/features/event/components/event-dashboard-header";
import { EventDashboardTabNav } from "@/features/event/components/event-dashboard-tab-nav";

export default async function EventDashboardLayout({
  children,
  params,
}: LayoutProps<"/admin/tournaments/[tournamentId]/events/[eventId]">) {
  const { tournamentId, eventId } = await params;
  const [event, competitors] = await Promise.all([
    getEvent(eventId),
    getCompetitors(tournamentId, 1, 0, { eventId }),
  ]);
  // Compared case-insensitively, since the URL's id may differ in case from the stored one.
  if (event?.tournament_id.toLowerCase() !== tournamentId.toLowerCase()) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col pt-4">
      <TabPageOnly
        basePath={`/admin/tournaments/${tournamentId}/events/${eventId}`}
        fallback={<h1 className="sr-only">{event.name}</h1>}
      >
        <EventDashboardHeader event={event} competitorCount={competitors.total} />
      </TabPageOnly>
      <EventDashboardTabNav />
      {/* Each tab's pattern starts under these tabs and runs edge to edge to the bottom. */}
      <div className="relative isolate -mx-4 -mb-20 flex-1 px-4 pt-6 pb-20 lg:-mx-10 lg:px-10">
        <PatternEdgeFade />
        {children}
      </div>
    </div>
  );
}
