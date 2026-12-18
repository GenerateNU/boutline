import { EventStatus } from "@/features/event/types/event";
import { PoolStageStatus } from "@/features/pool-stage/types/pool-stage";

export type EventStage = "pools" | "tableau" | "results";

interface CurrentEventStageInput {
  eventStatus: EventStatus;
  poolStageStatus: PoolStageStatus | null;
  hasDirectElimination: boolean;
}

// The stage an event's default tab should open on.
export function currentEventStage({
  eventStatus,
  poolStageStatus,
  hasDirectElimination,
}: CurrentEventStageInput): EventStage {
  if (eventStatus === "ended") {
    return "results";
  }

  return hasDirectElimination || poolStageStatus === "ended" ? "tableau" : "pools";
}
