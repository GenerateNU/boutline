"use client";

import { useParams, usePathname } from "next/navigation";

import { NavigationBar } from "@/components/primitives/navigation/navigation-bar";

// Reads the id from the URL because the loading screen is rendered without route params.
export function DashboardTabNav() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const pathname = usePathname();
  const basePath = `/admin/tournaments/${tournamentId}`;

  return (
    <div className="mx-auto w-full max-w-mobile px-4 pb-10 lg:max-w-none lg:px-10">
      <NavigationBar
        aria-label="Tournament management sections"
        surface="light"
        items={[
          { label: "Events", href: `${basePath}/events`, active: pathname.startsWith(`${basePath}/events`), replace: true },
          { label: "Fencers", href: `${basePath}/fencers`, active: pathname.startsWith(`${basePath}/fencers`), replace: true },
          { label: "Referees", href: `${basePath}/referees`, active: pathname.startsWith(`${basePath}/referees`), replace: true },
          { label: "Settings", href: `${basePath}/settings`, active: pathname.startsWith(`${basePath}/settings`), replace: true },
        ]}
      />
    </div>
  );
}
