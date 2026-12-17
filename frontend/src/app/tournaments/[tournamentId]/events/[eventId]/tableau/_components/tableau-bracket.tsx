"use client";

import { useEffect, useRef } from "react";

import type { PinnedEvent } from "@/features/pinning/types/pinning";
import type { TableauRound } from "@/features/tableau/types/tableau";
import { BracketRound } from "./bracket-round";
import { latestMatchingRoundId } from "./latest-matching-round";

interface RoundHighlight {
  roundId: string;
  count: number;
}

// How long scrolling pauses before settling and snapping to the nearest round.
const SCROLL_SETTLE_MS = 100;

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
  // The scroll container, used to read and set the horizontal scroll position.
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Each round's column element by round id, to measure where it sits.
  const columnRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hasMounted = useRef(false);
  // Debounce timer: fires once scrolling has stopped.
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // True while a scroll was started by picking a round button, so the settle
  // handler doesn't treat it as the user swiping and overwrite the pick.
  const scrollingToButtonPick = useRef(false);
  // True when the selected round changed because the user swiped there, so the
  // effect below shouldn't scroll again (it would jump back to the top).
  const focusFromSwipe = useRef(false);
  // The query the search effect last scrolled for. A round change arriving with a new
  // query came from the search, whose scroll to the match is the only one to run.
  const scrolledQuery = useRef(query);
  const firstRoundId = rounds[0]?.id;

  // Scrolls the bracket so the column sits at the left gutter, and the page so the
  // bout sits just below the search row and round buttons stuck to the top of the screen.
  function scrollToBout(column: HTMLElement, bout: HTMLElement) {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    // The 16px margin above the sticky block, its 46px search row, 16px gap and 40px
    // round buttons, then 24px of room.
    const clearance = 142;
    const gutter = parseFloat(getComputedStyle(scroller).scrollPaddingLeft) || 0;
    // The first round goes back to the start, past desktop's empty column.
    const left =
      column === columnRefs.current[firstRoundId]
        ? 0
        : scroller.scrollLeft +
          column.getBoundingClientRect().left -
          scroller.getBoundingClientRect().left -
          gutter;
    // The last rounds can't reach the left edge (nothing left to scroll), so clamp.
    const maxLeft = scroller.scrollWidth - scroller.clientWidth;
    const targetLeft = Math.min(Math.max(left, 0), maxLeft);
    // No movement means no scroll event, which would leave the pick flag stuck.
    if (Math.abs(targetLeft - scroller.scrollLeft) >= 1) {
      scrollingToButtonPick.current = true;
      scroller.scrollTo({ left: targetLeft, behavior: "smooth" });
    }
    // Only move the page when the bout is hidden, so a pick doesn't scroll the search away.
    const boutRect = bout.getBoundingClientRect();
    const boutHidden =
      boutRect.top < clearance || boutRect.bottom > window.innerHeight;
    if (boutHidden) {
      window.scrollTo({
        top: window.scrollY + boutRect.top - clearance,
        behavior: "smooth",
      });
    }
  }

  // Round picked in the button group (or by a swipe): scroll to its column by the left edge.
  useEffect(() => {
    // The first round is already in view on mount; any other selected round needs scrolling to.
    if (!hasMounted.current) {
      hasMounted.current = true;
      if (focusedRoundId === firstRoundId) {
        return;
      }
    }
    if (focusFromSwipe.current) {
      focusFromSwipe.current = false;
      return;
    }
    if (query !== scrolledQuery.current) {
      return;
    }
    const column = columnRefs.current[focusedRoundId];
    // The round's first (top) bout, or a TBA placeholder.
    const firstBout = column?.querySelector<HTMLElement>("[data-bout], [role='group']");
    if (column && firstBout) {
      scrollToBout(column, firstBout);
    }
    // Only a round change scrolls here; a query change alone is the search effect's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedRoundId, firstRoundId]);

  // On a new search, scroll to the first match in the latest round it appears in.
  // Declared after the effect above, which steps aside when the round came with the search.
  useEffect(() => {
    scrolledQuery.current = query;
    const roundId = latestMatchingRoundId(rounds, query);
    const column = roundId ? columnRefs.current[roundId] : null;
    const match = column?.querySelector<HTMLElement>("[data-matched]");
    if (column && match) {
      scrollToBout(column, match);
    }
    // Only re-run when the search text changes, not on every swipe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Clear any pending settle timer on unmount.
  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // Swiping the bracket updates the selected round button. Wait until scrolling
  // settles so we don't set state on every scroll event.
  function handleScroll() {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      // The scroll came from a button pick; the selection is already right.
      if (scrollingToButtonPick.current) {
        scrollingToButtonPick.current = false;
        return;
      }
      const roundId = snappedRoundId();
      if (roundId && roundId !== focusedRoundId) {
        focusFromSwipe.current = true;
        onFocusedRoundChange(roundId);
      }
    }, SCROLL_SETTLE_MS);
  }

  // Which round the user has scrolled to: the column closest to the left edge.
  function snappedRoundId(): string | undefined {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return undefined;
    }
    // At the far right the final round(s) can't reach the left edge, so pick the
    // last round explicitly instead of the nearest column.
    if (
      scroller.scrollLeft + scroller.clientWidth >=
      scroller.scrollWidth - 1
    ) {
      return rounds[rounds.length - 1]?.id;
    }
    const scrollerLeft = scroller.getBoundingClientRect().left;
    let nearest: { id: string; distance: number } | undefined;
    for (const round of rounds) {
      const column = columnRefs.current[round.id];
      if (!column) {
        continue;
      }
      const distance = Math.abs(
        column.getBoundingClientRect().left - scrollerLeft,
      );
      if (!nearest || distance < nearest.distance) {
        nearest = { id: round.id, distance };
      }
    }
    return nearest?.id;
  }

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
