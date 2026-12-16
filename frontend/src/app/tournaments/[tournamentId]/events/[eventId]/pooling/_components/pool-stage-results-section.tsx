import { getPoolStageResults } from "@/services/pool-stage/get-pool-stage-results";

import { PoolStageResults } from "./pool-stage-results";

export async function PoolStageResultsSection({ eventId }: { eventId: string }) {
  return <PoolStageResults initial={await getPoolStageResults(eventId)} eventId={eventId} />;
}
