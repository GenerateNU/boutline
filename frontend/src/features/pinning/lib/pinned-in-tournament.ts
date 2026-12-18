import { PinnedItems } from "@/features/pinning/types/pinning";
import { compareNames } from "@/lib/compare-names";

// Pins from every tournament share one store, so the page keeps only this tournament's.
export function pinnedInTournament(
  { bouts, clubs, pools, tableaus }: PinnedItems,
  eventNames: Record<string, string>,
  tournamentId?: string,
) {
  const inScope = <T extends { tournamentId: string }>(items: T[]) =>
    tournamentId ? items.filter((item) => item.tournamentId === tournamentId) : [...items];

  return {
    clubs: inScope(clubs).sort((a, b) => compareNames(a.name, b.name)),
    pools: inScope(pools),
    tableaus: inScope(tableaus).sort((a, b) =>
      compareNames(eventNames[a.eventId] ?? "", eventNames[b.eventId] ?? ""),
    ),
    bouts: inScope(bouts),
  };
}
