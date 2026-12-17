"use client";

import { usePathname } from "next/navigation";

interface TournamentTabTitleProps {
  tournamentId: string;
  children: React.ReactNode;
}

// The Overview puts the name in its info card, so only the other tabs draw it here. Matched
// on the URL, like TabPageOnly, so the loading screen above the layout agrees.
export function TournamentTabTitle({ tournamentId, children }: TournamentTabTitleProps) {
  const pathname = usePathname();
  const onOverview = pathname.replace(/\/+$/, "") === `/tournaments/${tournamentId}`;

  return onOverview ? null : children;
}
