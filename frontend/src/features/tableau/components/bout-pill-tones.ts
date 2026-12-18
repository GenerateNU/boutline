import type { TableauBout } from "@/features/tableau/types/tableau";
import type { PillTone } from "./bracket-fencer-row";

function pillTones({ status, top, bottom, winnerId }: TableauBout): [PillTone, PillTone] {
  if (status === "ended") {
    return [top.id === winnerId ? "winner" : "neutral", bottom.id === winnerId ? "winner" : "neutral"];
  }
  return status === "active" ? ["mint", "blue"] : ["neutral", "neutral"];
}

export { pillTones };
