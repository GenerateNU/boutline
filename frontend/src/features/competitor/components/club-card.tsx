"use client";

import { MockCountry } from "@/app/tournaments/[tournamentId]/_components/mock-country";
import { ListCard } from "@/components/primitives/list-card";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";

interface ClubCardProps {
  name: string;
  tournamentId: string;
  // Overrides the pin toggle.
  onTogglePin?: () => void;
}

function ClubCard({ name, tournamentId, onTogglePin }: ClubCardProps) {
  const { isPinned, togglePin } = usePinnedItems();
  const club = { tournamentId, name };

  return (
    <ListCard
      title={name}
      description={
        <>
          {/* Clubs have no stored location yet. */}
          <MockCountry /> &middot; Location TBC
        </>
      }
      href={`/tournaments/${encodeURIComponent(tournamentId)}/clubs/${encodeURIComponent(name)}`}
      pinned={isPinned("club", club)}
      onTogglePin={onTogglePin ?? (() => togglePin("club", club))}
    />
  );
}

export { ClubCard };
