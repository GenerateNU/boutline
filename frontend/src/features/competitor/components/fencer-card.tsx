"use client";

import { MockCountry } from "@/features/competitor/components/mock-country";
import { ListCard } from "@/components/primitives/list-card";
import { RatingBadge } from "@/components/primitives/rating-badge";
import { Text } from "@/components/primitives/text";
import { ratingLabel } from "@/features/competitor/lib/rating-label";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import type { Competitor } from "@/features/competitor/types/competitor";

interface FencerCardProps {
  competitor: Competitor;
  // Replaces the link to the fencer's page, e.g. to open a dialog about them.
  onSelect?: () => void;
  // Shown instead of the chevron when `onSelect` is set.
  selectIcon?: React.ReactNode;
  actions?: React.ReactNode;
  staff?: boolean;
  // Overrides the pin toggle.
  onTogglePin?: () => void;
}

interface FencerClubProps {
  team: string;
}

function FencerCardDescription({ team }: FencerClubProps) {
  return (
    <Text variant="caption" className="truncate uppercase @3xl:hidden">
      <MockCountry /> &middot; {team || "No club"}
    </Text>
  );
}

// In a wide list, club and country get their own columns.
function FencerCardColumns({ team }: FencerClubProps) {
  return (
    <Text variant="caption" className="hidden min-w-0 flex-[2] grid-cols-[1fr_6rem] gap-4 uppercase @3xl:grid">
      <span className="truncate">{team || "No club"}</span>
      <MockCountry />
    </Text>
  );
}

function FencerCard({ competitor, onSelect, selectIcon, actions, staff = false, onTogglePin }: FencerCardProps) {
  const { id, eventId, tournamentId, firstName, lastName, rating, ratingYear, team } = competitor;
  const { isPinned, togglePin } = usePinnedItems();
  const pinned = !staff && isPinned("fencer", id);
  // A fencer not entered in a tournament yet has no page to link to.
  const href =
    tournamentId &&
    `/tournaments/${encodeURIComponent(tournamentId)}/events/${encodeURIComponent(eventId)}/fencers/${encodeURIComponent(id)}`;

  return (
    <ListCard
      title={`${firstName} ${lastName}`}
      description={<FencerCardDescription team={team} />}
      details={<FencerCardColumns team={team} />}
      badge={<RatingBadge tone={pinned ? "filled" : "subtle"}>{ratingLabel(rating, ratingYear)}</RatingBadge>}
      href={onSelect ? undefined : href || undefined}
      onSelect={onSelect}
      selectIcon={selectIcon}
      pinned={staff ? undefined : pinned}
      onTogglePin={onTogglePin ?? (() => togglePin("fencer", id))}
      actions={actions}
      chevron={!staff}
    />
  );
}

export { FencerCard };
