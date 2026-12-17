import { Card, CardHeader, CardTitle } from "@/components/primitives/card";
import { RatingBadge } from "@/components/primitives/rating-badge";
import { Text } from "@/components/primitives/text";
import { ratingLabel } from "@/features/competitor/lib/rating-label";

import { ProposedPool } from "@/features/pool/types/proposed-pool";

interface ProposedPoolGroupProps {
  pool: ProposedPool;
}

function ProposedPoolGroup({ pool }: ProposedPoolGroupProps) {
  return (
    <Card className="font-manrope">
      <CardHeader>
        <CardTitle className="font-satoshi text-xl leading-6 font-medium text-charcoal">Pool {pool.number}</CardTitle>
      </CardHeader>
      <ol aria-label={`Pool ${pool.number} fencers`} className="flex flex-col gap-3">
        {pool.fencers.map((fencer) => (
          <li key={fencer.competitor_id} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col">
              <Text variant="subtitle">{`${fencer.first_name} ${fencer.last_name}`}</Text>
              <Text variant="caption">{fencer.team || "No club"}</Text>
            </div>
            <RatingBadge tone="subtle">{ratingLabel(fencer.rating, fencer.rating_year)}</RatingBadge>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export { ProposedPoolGroup };
