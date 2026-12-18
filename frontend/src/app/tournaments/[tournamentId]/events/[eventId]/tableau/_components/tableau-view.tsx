"use client";

import { cn } from "cn";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { ButtonGroup } from "@/components/primitives/button-group";
import { LastUpdated } from "@/components/primitives/last-updated";
import { PinButton } from "@/components/primitives/pin-button";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { useIsStuck } from "@/hooks/use-is-stuck";
import { loadingDraft } from "@/hooks/use-loading-draft";
import { useLiveQuery } from "@/hooks/use-live-query";
import type { PinnedEvent } from "@/features/pinning/types/pinning";
import type { Tableau } from "@/features/tableau/types/tableau";
import { fetchTableau } from "../../_services/fetch-tableau";
import { latestMatchingRoundId } from "./latest-matching-round";
import { RoundHighlight, TableauBracket } from "./tableau-bracket";
import { TableauList } from "./tableau-list";
import { tableauDraftKeys } from "../tableau-draft-helpers";
import { TableauToolbar } from "./tableau-toolbar";
import { TableauViewMode } from "../_types/tableau-view-mode";

// The controls' `top-4`, in pixels.
const STICKY_TOP = 16;

interface TableauViewProps {
  tableau: Tableau;
  event: PinnedEvent;
}

function TableauView({ tableau: initialTableau, event }: TableauViewProps) {
  const live = useLiveQuery(event.eventId, (signal) => fetchTableau(event.eventId, signal), {
    seed: { key: event.eventId, value: initialTableau },
  });
  const tableau = live.value ?? initialTableau;
  const { isPinned, togglePin } = usePinnedItems();
  const pinned = isPinned("tableau", event);
  const { sentinelRef, stuck } = useIsStuck(STICKY_TOP);
  const keys = tableauDraftKeys(event.eventId);
  const [view, setView] = useState(() => loadingDraft<TableauViewMode>(keys.view, "bracket"));
  // A linked ?q=, e.g. from the bout dialog, fills the search unless it was edited while loading.
  const linkedQuery = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(() => loadingDraft<string | null>(keys.query, null) ?? linkedQuery);
  // A search typed while the tableau loaded, or linked, opens on its round, as if typed here.
  const [pickedRoundId, setSelectedRoundId] = useState(
    () => latestMatchingRoundId(tableau.rounds, query) ?? tableau.rounds[0]?.id ?? "",
  );
  // A live draw can replace the rounds the pick came from.
  const selectedRoundId = tableau.rounds.some((round) => round.id === pickedRoundId)
    ? pickedRoundId
    : (tableau.rounds[0]?.id ?? "");
  const [highlight, setHighlight] = useState<RoundHighlight | undefined>(() => {
    const roundId = latestMatchingRoundId(tableau.rounds, query);
    return roundId ? { roundId, count: 1 } : undefined;
  });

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
