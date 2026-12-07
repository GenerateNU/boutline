"use client";

import { cn } from "cn";

import { TableauBackground } from "../[eventId]/tableau/_components/tableau-background";
import { useEventTab } from "../_hooks/use-event-tab";

interface EventTabBodyProps {
  children: React.ReactNode;
}

// Every tab sits in the centred mobile column; Pools, Tableau and Fencers leave it on laptops
// for a px-10 margin. The tableau also fills the screen under the tabs over its own background,
// so the bracket runs off the screen edge and the event title floats over the pattern.
function EventTabBody({ children }: EventTabBodyProps) {
  const tab = useEventTab();
  const tableau = tab === "tableau";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-mobile flex-col gap-4 px-4 pt-4 pb-20",
        (tab === "pooling" || tableau || tab === "fencers") && "lg:max-w-none lg:px-10",
        tableau &&
          "relative isolate min-h-[calc(100dvh-5.5rem)] max-w-none overflow-clip bg-fencing-white lg:min-h-[calc(100dvh-2.5rem)]",
      )}
    >
      {tableau && <TableauBackground />}
      {children}
    </div>
  );
}

export { EventTabBody };
