import { MockCountry } from "@/app/tournaments/[tournamentId]/_components/mock-country";
import { ListCard } from "@/components/primitives/list-card";
import { RatingBadge } from "@/components/primitives/rating-badge";
import { Text } from "@/components/primitives/text";
import type { ResultFencer } from "../_types/result-fencer";

interface RankingCardProps {
  fencer: ResultFencer;
  tournamentId: string;
  eventId: string;
}

function RankingCard({ fencer, tournamentId, eventId }: RankingCardProps) {
  return (
    <ListCard
      leading={<Text variant="title" className="shrink-0">{fencer.place}</Text>}
      title={`${fencer.firstName} ${fencer.lastName}`}
      description={
        <Text variant="caption" className="truncate uppercase">
          <MockCountry /> &middot; {fencer.club || "No club"}
        </Text>
      }
      badge={<RatingBadge tone="subtle">{fencer.rating}</RatingBadge>}
      href={`/tournaments/${encodeURIComponent(tournamentId)}/events/${encodeURIComponent(eventId)}/fencers/${encodeURIComponent(fencer.id)}`}
    />
  );
}

export { RankingCard };
