"use client";

import { cn } from "cn";

import { ButtonGroup } from "@/components/primitives/button-group";
import { LastUpdated } from "@/components/primitives/last-updated";
import { PinButton } from "@/components/primitives/pin-button";
import type { PinnedEvent } from "@/features/pinning/types/pinning";
import type { Tableau } from "@/features/tableau/types/tableau";
import { useTableauView } from "@/features/tableau/hooks/use-tableau-view";
import { TableauBracket } from "./tableau-bracket";
import { TableauList } from "./tableau-list";
import { TableauToolbar } from "./tableau-toolbar";

interface TableauViewProps {
  tableau: Tableau;
  event: PinnedEvent;
}

function TableauView({ tableau: initialTableau, event }: TableauViewProps) {
  const {
    live,
    tableau,
    pinned,
    togglePin,
    sentinelRef,
    stuck,
    view,
    setView,
    query,
    selectedRoundId,
    setSelectedRoundId,
    highlight,
    handleRoundPick,
    handleQueryChange,
  } = useTableauView(initialTableau, event);

  if (tableau.rounds.length === 0) {
    return (
      <>
        <p className="py-8 text-center text-muted-foreground lg:text-left">
          The tableau hasn&apos;t been drawn yet.
        </p>
        <LastUpdated updatedAt={live.updatedAt} failing={live.failing} />
      </>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="relative">
        <div ref={sentinelRef} aria-hidden />
        {/* Sticks while the page scrolls down the bracket, so the search and a round stay
            one tap away. */}
        <div className="sticky top-4 z-20 flex flex-col gap-4">
          {/* Once stuck, fades the cards scrolling underneath out instead of letting them
              collide with the controls; at rest it would cover the page around them. Opaque
              across the row down to the pills, so their scroll-edge fade shows page, not cards,
              then fading out over the 2.5rem below them. */}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute -inset-x-4 -top-4 -bottom-10 -z-10 bg-background opacity-0 backdrop-blur-sm transition-opacity duration-150 ease-in-out mask-b-from-[calc(100%-2.5rem)] lg:-inset-x-10",
              { "opacity-100": stuck },
            )}
          />
          <TableauToolbar
            query={query}
            onQueryChange={handleQueryChange}
            view={view}
            onViewChange={setView}
            pin={
              <PinButton
                variant="outline"
                size="sm"
                active={pinned}
                className="shadow-sm"
                aria-label={pinned ? "Unpin tableau" : "Pin tableau"}
                onClick={() => togglePin("tableau", event)}
              />
            }
          />
          <ButtonGroup
            aria-label="Rounds"
            options={tableau.rounds.map((round) => ({
              value: round.id,
              label: round.name,
            }))}
            value={selectedRoundId}
            onValueChange={handleRoundPick}
            className="-mx-4 px-4 lg:-mx-10 lg:px-10 lg:*:w-32 lg:*:flex-none *:aria-[pressed=false]:not-hover:bg-background"
          />
        </div>

        {view === "bracket" ? (
          <TableauBracket
            rounds={tableau.rounds}
            focusedRoundId={selectedRoundId}
            onFocusedRoundChange={setSelectedRoundId}
            highlight={highlight}
            query={query}
            event={event}
          />
        ) : (
          <div className="pt-6 pb-6">
            <TableauList
              rounds={tableau.rounds}
              selectedRoundId={selectedRoundId}
              query={query}
            />
          </div>
        )}
      </div>
      <LastUpdated updatedAt={live.updatedAt} failing={live.failing} className="pb-6" />
    </div>
  );
}

export { TableauView };
