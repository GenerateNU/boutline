import { getPoolStageResults } from "@/features/pool-stage/services/get-pool-stage-results";

import { PoolStageResults } from "@/features/pool-stage/components/pool-stage-results";

export async function PoolStageResultsSection({ eventId }: { eventId: string }) {
  return <PoolStageResults initial={await getPoolStageResults(eventId)} eventId={eventId} />;
}
