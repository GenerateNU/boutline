import type { TableauBout } from "../../_types/tableau";
import type { PillTone } from "./bracket-fencer-row";

function endedTone(fencerId: string, winnerId?: string): PillTone {
  return fencerId === winnerId ? "winner" : "neutral";
}

function pillTones({ status, top, bottom, winnerId }: TableauBout): [PillTone, PillTone] {
  if (status === "ended") {
    return [endedTone(top.id, winnerId), endedTone(bottom.id, winnerId)];
  }
  return status === "active" ? ["mint", "blue"] : ["neutral", "neutral"];
}

export { pillTones };
