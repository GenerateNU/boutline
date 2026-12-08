"use client";

import { cn } from "cn";

import { Background, type BackgroundVersion } from "@/components/primitives/background";
import { PatternEdgeFade } from "@/components/primitives/pattern-edge-fade";

import { TableauBackground } from "../[eventId]/tableau/_components/tableau-background";
import { useEventTab } from "../_hooks/use-event-tab";

const TAB_BACKGROUNDS: Partial<Record<string, BackgroundVersion>> = { pooling: 3, results: 6, fencers: 4 };

interface EventTabBodyProps {
  children: React.ReactNode;
}

// Every tab sits in the centred mobile column; Pools, Tableau and Fencers leave it on laptops
// for a px-10 margin. The tableau also fills the screen under the tabs over its own background,
// so the bracket runs off the screen edge and the event title floats over the pattern.
// Pools, Results and Fencers keep the column but span the screen through its padding, so their
// pattern isn't clipped to the column's width.
function EventTabBody({ children }: EventTabBodyProps) {
  const tab = useEventTab();
  const tableau = tab === "tableau";
  const background = tab && TAB_BACKGROUNDS[tab];

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-mobile flex-col gap-4 px-4 pt-4 pb-20",
        background &&
          "relative isolate min-h-[calc(100dvh-5.5rem)] max-w-none px-[max(--spacing(4),calc((100%-var(--container-mobile))/2+--spacing(4)))] lg:min-h-[calc(100dvh-2.5rem)]",
        (tab === "pooling" || tableau || tab === "fencers") && "lg:max-w-none lg:px-10",
        tableau &&
          "relative isolate min-h-[calc(100dvh-5.5rem)] max-w-none overflow-clip bg-fencing-white lg:min-h-[calc(100dvh-2.5rem)]",
      )}
    >
      {tableau && <TableauBackground />}
      {background && <Background version={background} className="opacity-50" />}
      {(tableau || background) && <PatternEdgeFade />}
      {children}
    </div>
  );
}

export { EventTabBody };
