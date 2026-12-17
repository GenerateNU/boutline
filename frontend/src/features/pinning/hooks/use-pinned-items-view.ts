import { useMemo, useState } from "react";

import { useFencerDialog } from "@/features/competitor/hooks/use-fencer-dialog";
import type { PendingUnpin } from "@/features/pinning/components/confirm-unpin-modal";
import { usePinnedBouts } from "@/features/pinning/hooks/use-pinned-bouts";
import { usePinnedFencers } from "@/features/pinning/hooks/use-pinned-fencers";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { usePinnedPools } from "@/features/pinning/hooks/use-pinned-pools";
import { pinnedInTournament } from "@/features/pinning/lib/pinned-in-tournament";

export function usePinnedItemsView(eventNames: Record<string, string>, tournamentId?: string) {
  const { pinned, togglePin } = usePinnedItems();
  const fencerDialog = useFencerDialog();
  // Unpins here ask first.
  const [pendingUnpin, setPendingUnpin] = useState<PendingUnpin | null>(null);
  const scoped = useMemo(
    () => pinnedInTournament(pinned, eventNames, tournamentId),
    [pinned, eventNames, tournamentId],
  );
  const fencers = usePinnedFencers(tournamentId);
  const pools = usePinnedPools(scoped.pools);
  const bouts = usePinnedBouts(scoped.bouts);

  // Wait until each request has either loaded or failed, so no section flashes its empty message.
  const loading =
    (!fencers.fencers && !fencers.error) || (!pools.pools && !pools.error) || (!bouts.bouts && !bouts.error);

  return { togglePin, fencerDialog, pendingUnpin, setPendingUnpin, scoped, fencers, pools, bouts, loading };
}
