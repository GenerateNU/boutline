import { Ref } from "react";

import { PinnedEvent } from "@/features/pinning/types/pinning";
import { TableauBout, TableauRound } from "@/features/tableau/types/tableau";
import { BracketGroup, type Slot } from "./bracket-group";

function pairUp(slots: Slot[]): Slot[][] {
  const pairs: Slot[][] = [];
  for (let index = 0; index < slots.length; index += 2) {
    pairs.push(slots.slice(index, index + 2));
  }
  return pairs;
}

interface BracketRoundProps {
  round: TableauRound;
  isFirst: boolean;
  isLast: boolean;
  // Changes on each round button pick, replaying the column's highlight.
  highlightKey?: number;
  query: string;
  event: PinnedEvent;
  ref: Ref<HTMLDivElement>;
}

// One column of a tableau's bracket, e.g. "Semi-finals": its matches and the
// connector lines to the next round.
function BracketRound({
  round,
  isFirst,
  isLast,
  highlightKey,
  query,
  event,
  ref,
}: BracketRoundProps) {
  // A bout goes in the slot matching its number; a slot is empty for a bye or until its bout exists.
  const boutsByNumber = new Map<number, TableauBout>();
  for (const bout of round.bouts) {
    if (!boutsByNumber.has(bout.number)) {
      boutsByNumber.set(bout.number, bout);
    }
  }
  const slots = Array.from({ length: round.size / 2 }, (_, index) =>
    boutsByNumber.get(index + 1),
  );
  const groups = isLast ? slots.map((slot) => [slot]) : pairUp(slots);

  return (
    <div
      ref={ref}
      aria-label={round.name}
      className="relative isolate flex w-63.5 shrink-0 snap-start flex-col"
    >
      {highlightKey !== undefined && (
        <div
          key={highlightKey}
          aria-hidden
          className="absolute -inset-3 -z-10 animate-highlight rounded-[12px] bg-blue-light/60 opacity-0"
        />
      )}
      {groups.map((group, groupIndex) => (
        <BracketGroup
          key={groupIndex}
          slots={group}
          roundName={round.name}
          pullPair={isFirst}
          query={query}
          event={event}
        />
      ))}
    </div>
  );
}

export { BracketRound };
