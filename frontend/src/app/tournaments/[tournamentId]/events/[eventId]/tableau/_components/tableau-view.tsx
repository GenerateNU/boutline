"use client";

import { useState } from "react";
import AccountTreeOutlined from "@mui/icons-material/AccountTreeOutlined";
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import ListOutlined from "@mui/icons-material/ListOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";

import { Button } from "@/components/primitives/button";
import { ButtonGroup } from "@/components/primitives/button-group";
import { IconSwap } from "@/components/primitives/icon-swap";
import { Input } from "@/components/primitives/input";
import { PinButton } from "@/components/primitives/pin-button";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import type { PinnedEvent } from "@/features/pinning/types/pinning";
import type { Tableau } from "../../_types/tableau";
import { latestMatchingRoundId } from "./latest-matching-round";
import { RoundHighlight, TableauBracket } from "./tableau-bracket";
import { TableauList } from "./tableau-list";

type View = "bracket" | "list";

interface TableauViewProps {
  tableau: Tableau;
  boutBasePath: string;
  event: PinnedEvent;
}

function TableauView({ tableau, boutBasePath, event }: TableauViewProps) {
  const { isPinned, togglePin } = usePinnedItems();
  const pinned = isPinned("tableau", event);
  const [view, setView] = useState<View>("bracket");
  const [selectedRoundId, setSelectedRoundId] = useState(
    tableau.rounds[0]?.id ?? "",
  );
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState<RoundHighlight>();

  // Flashes a round's column, so the eye lands on it once it's scrolled in, or on
  // laptops, where every round is already on screen.
  function highlightRound(roundId: string) {
    setHighlight((previous) => ({
      roundId,
      count: (previous?.count ?? 0) + 1,
    }));
  }

  function handleRoundPick(roundId: string) {
    setSelectedRoundId(roundId);
    highlightRound(roundId);
  }

  // Jumps to the furthest-along round the searched fencer appears in. It highlights when a
  // search starts or its match moves round, not again on every keystroke.
  function handleQueryChange(next: string) {
    setQuery(next);
    const roundId = latestMatchingRoundId(tableau.rounds, next);
    if (roundId) {
      setSelectedRoundId(roundId);
      if (query === "" || roundId !== selectedRoundId) {
        highlightRound(roundId);
      }
    }
  }

  if (tableau.rounds.length === 0) {
    return (
      <p className="py-8 text-center text-muted-foreground lg:text-left">
        The tableau hasn&apos;t been drawn yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="relative">
        {/* Sticks while the page scrolls down the bracket, so the search and a round stay
            one tap away. */}
        <div className="sticky top-4 z-20 flex flex-col gap-4">
          <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-3">
            <label className="flex h-11.5 min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-outline bg-background px-4 shadow-sm">
              <Input
                type="text"
                aria-label="Search fencers or clubs"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Enter search text"
                className="h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 placeholder:text-neutral-secondary focus-visible:ring-0"
              />
              <IconSwap
                active={query !== ""}
                icon={
                  <SearchOutlined
                    aria-hidden
                    className="size-5 text-neutral-secondary"
                  />
                }
                activeIcon={
                  <Button
                    variant="text"
                    size="icon"
                    className="size-6 text-neutral-secondary [&_svg]:size-5"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <CancelOutlined aria-hidden />
                  </Button>
                }
              />
            </label>
            <Button
              variant="outline"
              size="icon"
              className="size-11.5 rounded-[12px] border-outline text-neutral-secondary hover:bg-muted [&_svg]:size-6"
              aria-label={view === "bracket" ? "Show as list" : "Show as bracket"}
              onClick={() => setView(view === "bracket" ? "list" : "bracket")}
            >
              <IconSwap
                active={view === "list"}
                icon={<ListOutlined />}
                // The glyph's two right-hand boxes pull its weight up and right of its box's centre.
                activeIcon={<AccountTreeOutlined className="-translate-x-px translate-y-px" />}
              />
            </Button>
            <PinButton
              variant="outline"
              size="sm"
              active={pinned}
              className="shadow-sm"
              aria-label={pinned ? "Unpin tableau" : "Pin tableau"}
              onClick={() => togglePin("tableau", event)}
            />
          </div>
          <ButtonGroup
            aria-label="Rounds"
            options={tableau.rounds.map((round) => ({
              value: round.id,
              label: round.name,
            }))}
            value={selectedRoundId}
            onValueChange={handleRoundPick}
            className="-mx-4 px-4 lg:-mx-10 lg:px-10 lg:*:w-32 lg:*:flex-none"
          />
        </div>

        {view === "bracket" ? (
          <TableauBracket
            rounds={tableau.rounds}
            focusedRoundId={selectedRoundId}
            onFocusedRoundChange={setSelectedRoundId}
            highlight={highlight}
            query={query}
            boutBasePath={boutBasePath}
          />
        ) : (
          <div className="pt-6 pb-6">
            <TableauList
              rounds={tableau.rounds}
              selectedRoundId={selectedRoundId}
              query={query}
              boutBasePath={boutBasePath}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export { TableauView };
