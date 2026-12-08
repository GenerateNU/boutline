"use client";

import { cn } from "cn";

import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import type { TableauBout } from "../../_types/tableau";
import { BoutLocation } from "./bout-location";
import { BoutPinButton } from "./bout-pin-button";
import { BracketFencerRow } from "./bracket-fencer-row";
import { pillTones } from "./bout-pill-tones";

interface BracketMatchProps {
  bout: TableauBout;
  dimmed: boolean; // true when it doesn't match a search
  matched?: boolean; // true when it matches a non-empty search
}

function BracketMatch({
  bout,
  dimmed = false,
  matched = false,
}: BracketMatchProps) {
  const { isPinned, togglePin } = usePinnedItems();
  const pinned = isPinned("bout", bout.id);
  const live = bout.status === "active";
  const [topTone, bottomTone] = pillTones(bout);
  const muted = bout.status === "upcoming";

  return (
    <div
      data-bout
      className={cn(
        "relative w-full rounded-lg shadow-md",
        pinned ? "bg-blue-lightest" : "bg-card",
        matched && "h-35 border-2 border-blue-vivid",
        !matched && live && "h-34.75 border-[1.5px] border-accent-green",
        !matched && !live && "h-34.5 border border-outline",
        !matched && muted && "border-dashed",
        dimmed && "dimmed",
      )}
    >
      <div data-matched={matched || undefined} className="h-full px-3">
        {live && <span className="sr-only">Live</span>}
        <div className="flex h-full flex-col">
          <BoutLocation location={bout.location} className="mt-3 mr-7" />
          <div className="flex flex-1 flex-col divide-y divide-outline">
            <BracketFencerRow
              fencer={bout.top}
              score={bout.topScore}
              pillTone={topTone}
              muted={muted}
            />
            <BracketFencerRow
              fencer={bout.bottom}
              score={bout.bottomScore}
              pillTone={bottomTone}
              muted={muted}
            />
          </div>
        </div>
      </div>
      <BoutPinButton
        pinned={pinned}
        onClick={() => togglePin("bout", bout.id)}
      />
    </div>
  );
}

export { BracketMatch };
