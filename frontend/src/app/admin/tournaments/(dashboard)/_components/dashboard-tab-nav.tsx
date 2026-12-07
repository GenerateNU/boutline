"use client";

import { useParams, usePathname } from "next/navigation";

import { DashboardTab } from "./dashboard-tab";

// Reads the id from the URL because the loading screen is rendered without route params.
export function DashboardTabNav() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const pathname = usePathname();
  const basePath = `/admin/tournaments/${tournamentId}`;

  return (
    <div className="mx-auto w-full max-w-mobile px-4">
      <nav aria-label="Tournament management sections" className="flex border-b border-outline font-manrope">
        <DashboardTab label="Fencers" href={basePath} active={pathname === basePath} />
        <DashboardTab label="Referees" href={`${basePath}/referees`} active={pathname.startsWith(`${basePath}/referees`)} />
        <DashboardTab label="Events" href={`${basePath}/events`} active={pathname.startsWith(`${basePath}/events`)} />
        <DashboardTab label="Settings" href={`${basePath}/settings`} active={pathname.startsWith(`${basePath}/settings`)} />
      </nav>
    </div>
  );
}
