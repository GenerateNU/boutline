"use client";

import type { PinnedEvent } from "@/features/pinning/types/pinning";
import type { TableauRound } from "@/features/tableau/types/tableau";
import { BracketRound } from "./bracket-round";
import { useTableauBracketScroll } from "@/features/tableau/hooks/use-tableau-bracket-scroll";
import { RoundHighlight } from "@/features/tableau/types/round-highlight";

interface TableauBracketProps {
  rounds: TableauRound[];
  focusedRoundId: string;
  onFocusedRoundChange: (roundId: string) => void;
  highlight?: RoundHighlight;
  query: string;
  event: PinnedEvent;
}

// The entire tableau bracket: every bracket-round side by side in a horizontal row.
// Each column is a BracketRound.
function TableauBracket({
  rounds,
  focusedRoundId,
  onFocusedRoundChange,
  highlight,
  query,
  event,
}: TableauBracketProps) {
  const { scrollerRef, columnRefs, handleScroll } = useTableauBracketScroll(
    rounds,
    focusedRoundId,
    onFocusedRoundChange,
    query,
  );

  return (
    // Scrolls sideways only; the page scrolls it vertically. The negative margin runs it to
    // the screen edges, and scroll-px snaps columns to the page gutter rather than the edge.
    <div
      ref={scrollerRef}
      onScroll={handleScroll}
      className="-mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pt-6 pb-6 lg:-mx-10 lg:scroll-px-10 lg:px-10"
    >
      <div className="flex w-max gap-11.5">
        {/* Desktop's empty column before the first round. */}
        <div aria-hidden className="hidden w-63.5 shrink-0 snap-start lg:block" />
        {rounds.map((round, roundIndex) => (
          <BracketRound
            key={round.id}
            ref={(element) => {
              columnRefs.current[round.id] = element;
            }}
            round={round}
            isFirst={roundIndex === 0}
            isLast={roundIndex === rounds.length - 1}
            highlightKey={
              highlight?.roundId === round.id ? highlight.count : undefined
            }
            query={query}
            event={event}
          />
        ))}
        {/* Room past the final so it can scroll to the middle of the screen: half the screen
            beside the column, less the gap before this and the scroller's right padding. */}
        <div
          aria-hidden
          className="w-[max(0px,calc((100vw_-_--spacing(63.5))/2_-_--spacing(15.5)))] shrink-0 lg:w-[max(0px,calc((100vw_-_--spacing(63.5))/2_-_--spacing(21.5)))]"
        />
      </div>
    </div>
  );
}

export { TableauBracket };
export type { RoundHighlight };
