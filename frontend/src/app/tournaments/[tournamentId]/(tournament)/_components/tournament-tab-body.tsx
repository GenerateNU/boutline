"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";

import { Background, type BackgroundVersion } from "@/components/primitives/background";
import { PatternEdgeFade } from "@/components/primitives/pattern-edge-fade";

// Fencers shares its pattern with an event's Fencers tab.
const TAB_BACKGROUNDS: Partial<Record<string, BackgroundVersion>> = {
  overview: 1,
  events: 8,
  clubs: 2,
  fencers: 4,
};

interface TournamentTabBodyProps {
  children: React.ReactNode;
}

// Every tab leaves the column on laptops. A tab with a pattern also spans the screen through its
// padding below that, so the pattern isn't clipped to the column's width.
function TournamentTabBody({ children }: TournamentTabBodyProps) {
  // Indexed rather than matched on the id, since the pathname is percent-encoded and params aren't.
  const tab = usePathname().split("/")[3] || "overview";
  const background = TAB_BACKGROUNDS[tab];

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-mobile flex-col gap-4 px-4 pt-4 pb-20 font-manrope",
        background &&
          "relative isolate min-h-[calc(100dvh-5.5rem)] max-w-none px-[max(--spacing(4),calc((100%-var(--container-mobile))/2+--spacing(4)))] lg:min-h-[calc(100dvh-2.5rem)]",
        "lg:max-w-none lg:px-10",
      )}
    >
      {background && (
        <>
          <Background version={background} className="opacity-50" />
          <PatternEdgeFade />
        </>
      )}
      {children}
    </div>
  );
}

export { TournamentTabBody };
