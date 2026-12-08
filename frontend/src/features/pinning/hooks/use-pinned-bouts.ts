"use client";

import { useSyncExternalStore } from "react";

import { TableauBout, TableauRound } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";
import { fetchPinnedTableaus } from "@/features/pinning/services/pinned-bouts-query";
import { PinnedBout } from "@/features/pinning/types/pinning";
import { useLiveQuery } from "@/lib/hooks/use-live-query";

interface PinnedBoutEntry {
  bout: TableauBout;
  round: TableauRound;
  pin: PinnedBout;
}

interface PinnedBouts {
  bouts: PinnedBoutEntry[] | null;
  error: string | null;
  updatedAt: number | null;
  failing: boolean;
}

const subscribe = () => () => {};

// bouts and error both null means loading. Mirrors usePinnedPools: the pin
// supplies the event, the live tableau supplies the bout and its round.
function usePinnedBouts(pins: PinnedBout[]): PinnedBouts {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  // Keyed on events so unpinning one of an event's bouts doesn't refetch its tableau.
  const eventsKey = [...new Set(pins.map(({ eventId }) => eventId))].sort().join(",");
  const { value: tableaus, error, updatedAt, failing } = useLiveQuery(
    eventsKey,
    (signal) => fetchPinnedTableaus(eventsKey ? eventsKey.split(",") : [], signal),
    { enabled: hydrated, keepPrevious: true },
  );

  if (!tableaus) {
    return { bouts: null, error, updatedAt, failing };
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
  return { bouts, error: null, updatedAt, failing };
}

export { usePinnedBouts };
export type { PinnedBoutEntry };
