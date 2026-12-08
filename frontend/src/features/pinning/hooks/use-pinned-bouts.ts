"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { Tableau, TableauBout, TableauRound } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";
import { fetchPinnedTableaus } from "@/features/pinning/services/pinned-bouts-query";
import { PinnedBout } from "@/features/pinning/types/pinning";
import { errorMessage } from "@/utils/error-message";

interface PinnedBoutEntry {
  bout: TableauBout;
  round: TableauRound;
  pin: PinnedBout;
}

interface PinnedBouts {
  bouts: PinnedBoutEntry[] | null;
  error: string | null;
}

interface Settled {
  tableaus: Record<string, Tableau> | null;
  error: string | null;
}

const subscribe = () => () => {};

// bouts and error both null means loading. Mirrors usePinnedPools: the pin
// supplies the event, the live tableau supplies the bout and its round.
function usePinnedBouts(pins: PinnedBout[]): PinnedBouts {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [settled, setSettled] = useState<Settled | null>(null);
  // Keyed on events so unpinning one of an event's bouts doesn't refetch its tableau.
  const eventsKey = [...new Set(pins.map(({ eventId }) => eventId))].sort().join(",");

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    let ignore = false;
    async function load() {
      try {
        const tableaus = await fetchPinnedTableaus(eventsKey ? eventsKey.split(",") : []);
        if (!ignore) {
          setSettled({ tableaus, error: null });
        }
      } catch (caught) {
        if (!ignore) {
          setSettled({ tableaus: null, error: errorMessage(caught) });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [hydrated, eventsKey]);

  if (!hydrated || !settled) {
    return { bouts: null, error: null };
  }
  const { tableaus } = settled;
  if (!tableaus) {
    return { bouts: null, error: settled.error };
  }
  // A bout the tableau no longer has is omitted.
  const bouts = pins.flatMap((pin) => {
    for (const round of tableaus[pin.eventId]?.rounds ?? []) {
      const bout = round.bouts.find(({ id }) => id === pin.id);
      if (bout) {
        return [{ bout, round, pin }];
      }
    }
    return [];
  });
  return { bouts, error: null };
}

export { usePinnedBouts };
export type { PinnedBoutEntry };
