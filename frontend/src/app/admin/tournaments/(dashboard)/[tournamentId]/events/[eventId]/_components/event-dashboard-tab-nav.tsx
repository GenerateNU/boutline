"use client";

import { useParams, usePathname } from "next/navigation";

import { EventDashboardTab } from "./event-dashboard-tab";

// The light, in-page tab row from the event dashboard design, rather than TabNav's obsidian
// row under the global nav. Reads the ids from the URL so the loading screen can draw it too.
export function EventDashboardTabNav() {
  const { tournamentId, eventId } = useParams<{ tournamentId: string; eventId: string }>();
  const pathname = usePathname();
  const basePath = `/admin/tournaments/${tournamentId}/events/${eventId}`;
  // The Pools tab is the dashboard root and also owns each pool's detail page.
  const poolsActive = pathname === basePath || pathname.startsWith(`${basePath}/pools/`);

  return (
    <nav aria-label="Event sections" className="flex border-b border-outline font-manrope">
      <EventDashboardTab label="Pools" href={basePath} active={poolsActive} />
      <EventDashboardTab label="Fencers" href={`${basePath}/fencers`} active={pathname.startsWith(`${basePath}/fencers`)} />
      <EventDashboardTab label="Results" href={`${basePath}/results`} active={pathname.startsWith(`${basePath}/results`)} />
      <EventDashboardTab label="Settings" href={`${basePath}/settings`} active={pathname.startsWith(`${basePath}/settings`)} />
    </nav>
  );
}
