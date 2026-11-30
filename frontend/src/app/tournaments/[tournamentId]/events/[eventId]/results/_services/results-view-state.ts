import type { DirectEliminationStatus } from "@/types/direct-elimination";
import type { EventStatus } from "@/features/event/types/event";
import type { PoolStageStatus } from "@/types/pool-stage";

type ResultsViewState = "empty" | "qualifying" | "final";

interface ResultsViewStateParams {
  poolStageStatus: PoolStageStatus | null;
  directEliminationStatus: DirectEliminationStatus | null;
  eventStatus: EventStatus;
}

// Checked in this order so a DE-less ended event reaches "final" even though its
// pool stage row may never be marked ended.
function resultsViewState({
  poolStageStatus,
  directEliminationStatus,
  eventStatus,
}: ResultsViewStateParams): ResultsViewState {
  if (directEliminationStatus === "ended" || (directEliminationStatus === null && eventStatus === "ended")) {
    return "final";
  }
  if (poolStageStatus === "ended") {
    return "qualifying";
  }
  return "empty";
}

export { resultsViewState };
export type { ResultsViewState };
