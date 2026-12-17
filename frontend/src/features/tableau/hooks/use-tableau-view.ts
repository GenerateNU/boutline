import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { useIsStuck } from "@/hooks/use-is-stuck";
import { loadingDraft } from "@/hooks/use-loading-draft";
import { useLiveQuery } from "@/hooks/use-live-query";
import type { PinnedEvent } from "@/features/pinning/types/pinning";
import type { Tableau } from "@/features/tableau/types/tableau";
import { fetchTableau } from "@/features/tableau/services/fetch-tableau";
import { latestMatchingRoundId } from "@/features/tableau/lib/latest-matching-round";
import { tableauDraftKeys } from "@/features/tableau/lib/tableau-draft-helpers";
import { RoundHighlight } from "@/features/tableau/types/round-highlight";
import { TableauViewMode } from "@/features/tableau/types/tableau-view-mode";

// The controls' `top-4`, in pixels.
const STICKY_TOP = 16;

export function useTableauView(initialTableau: Tableau, event: PinnedEvent) {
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

  return {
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
  };
}
