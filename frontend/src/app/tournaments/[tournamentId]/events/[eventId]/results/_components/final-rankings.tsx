import { Text } from "@/components/primitives/text";
import type { ResultFencer } from "../_types/result-fencer";
import { RankingCard } from "./ranking-card";

interface FinalRankingsProps {
  fencers: ResultFencer[];
  tournamentId: string;
  eventId: string;
}

function FinalRankings({ fencers, tournamentId, eventId }: FinalRankingsProps) {
  return (
    <div className="flex flex-col gap-3">
      <Text as="h2" variant="body" className="text-charcoal">
        Rankings
      </Text>
      <ul className="flex flex-col gap-3">
        {fencers.map((fencer) => (
          <li key={fencer.id}>
            <RankingCard fencer={fencer} tournamentId={tournamentId} eventId={eventId} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export { FinalRankings };
