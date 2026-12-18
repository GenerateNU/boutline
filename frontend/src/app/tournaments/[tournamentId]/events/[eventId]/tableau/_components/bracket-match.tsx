"use client";

import { cn } from "cn";

import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { PinnedEvent } from "@/features/pinning/types/pinning";
import { TableauBout } from "@/features/tableau/types/tableau";
import { BoutAuditDialog } from "@/features/tableau/components/bout-audit-dialog";
import { BoutLocation } from "./bout-location";
import { BoutPinButton } from "./bout-pin-button";
import { BracketFencerRow } from "@/features/tableau/components/bracket-fencer-row";
import { pillTones } from "@/features/tableau/components/bout-pill-tones";

interface BracketMatchProps {
  bout: TableauBout;
  event: PinnedEvent;
  dimmed: boolean; // true when it doesn't match a search
  matched?: boolean; // true when it matches a non-empty search
  roundName: string;
}

function BracketMatch({
  bout,
  event,
  dimmed = false,
  matched = false,
  roundName,
}: BracketMatchProps) {
  const { isPinned, togglePin } = usePinnedItems();
  const pin = { ...event, id: bout.id };
  const pinned = isPinned("bout", pin);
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
      <BoutAuditDialog bout={bout} roundName={roundName} />
      <BoutPinButton
        pinned={pinned}
        onClick={() => togglePin("bout", pin)}
      />
    </div>
  );
}

export { BracketMatch };
