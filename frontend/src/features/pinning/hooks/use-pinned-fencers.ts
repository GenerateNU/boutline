"use client";

import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { useHydrated } from "@/hooks/use-hydrated";
import { useLiveQuery } from "@/hooks/use-live-query";
import { fetchPinnedFencers } from "@/features/pinning/services/pinned-items-query";
import type { Competitor } from "@/features/competitor/types/competitor";

interface PinnedFencers {
  fencers: Competitor[] | null;
  error: string | null;
}

// fencers and error both null means loading. With a tournamentId, only that
// tournament's pins come back; pins are stored for every tournament together.
function usePinnedFencers(tournamentId?: string): PinnedFencers {
  // Pins live in sessionStorage, which the server render can't see; waiting for
  // hydration keeps "No pinned fencers yet" from flashing before they load.
  const hydrated = useHydrated();
  const { pinned } = usePinnedItems();
  const idsKey = pinned.fencerIds.join(",");
  const { value, error } = useLiveQuery(
    idsKey,
    () => fetchPinnedFencers(idsKey ? idsKey.split(",") : []),
    { enabled: hydrated, keepPrevious: true, poll: false },
  );

  // While a refetch is in flight the last result stays on screen, minus anything
  // unpinned since, so unpinning removes one card instead of reloading the list.
  const fencers = value?.filter(
    (fencer) =>
      pinned.fencerIds.includes(fencer.id) &&
      (!tournamentId || fencer.tournamentId === tournamentId),
  );
  return { fencers: fencers ?? null, error };
}

export { usePinnedFencers };
