"use client";

import { useParams, usePathname } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";

// Reads the ids from the URL so the loading screen can draw it too.
export function EventDashboardTabNav() {
  const { tournamentId, eventId } = useParams<{ tournamentId: string; eventId: string }>();
  const pathname = usePathname();
  const basePath = `/admin/tournaments/${tournamentId}/events/${eventId}`;
  // The Pools tab is the dashboard root and also owns each pool's detail page.
  const poolsActive = pathname === basePath || pathname.startsWith(`${basePath}/pools/`);

  return (
    <NavigationBar
      aria-label="Event sections"
      surface="light"
      className="lg:*:flex-none lg:*:px-4"
      items={[
        { label: "Pools", href: basePath, active: poolsActive, replace: true },
        { label: "Fencers", href: `${basePath}/fencers`, active: pathname.startsWith(`${basePath}/fencers`), replace: true },
        { label: "Results", href: `${basePath}/results`, active: pathname.startsWith(`${basePath}/results`), replace: true },
        { label: "Settings", href: `${basePath}/settings`, active: pathname.startsWith(`${basePath}/settings`), replace: true },
      ]}
    />
  );
}
