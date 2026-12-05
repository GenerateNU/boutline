"use client";

import { usePathname } from "next/navigation";

import { Text } from "@/components/primitives/text";

interface TournamentTabTitleProps {
  tournamentId: string;
  name: string;
}

// The Overview puts the name in its info card, so only the other tabs draw it here. Matched
// on the URL, like TabPageOnly, so the loading screen above the layout agrees.
export function TournamentTabTitle({ tournamentId, name }: TournamentTabTitleProps) {
  const pathname = usePathname();
  const onOverview = pathname.replace(/\/+$/, "") === `/tournaments/${tournamentId}`;

  if (onOverview) {
    return null;
  }

  return (
    <Text as="h1" variant="title" className="uppercase">
      {name}
    </Text>
  );
}
