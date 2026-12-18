import { Suggestion } from "@/components/primitives/filter-search-field";

import { PoolSheetOptions } from "@/features/pool/types/pool-board";

import { PoolFilterOptions } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_types/pool-filters";

export function poolFilterOptions({ pool_numbers, fencers, clubs }: PoolSheetOptions): PoolFilterOptions {
  return { fencers, clubs, poolNumbers: pool_numbers };
}

// FilterSearchField shows nothing for null, so suggestions only appear once something is typed.
export function matchingSuggestions(options: string[], query: string): Suggestion[] | null {
  const term = query.trim().toLowerCase();
  if (term === "") {
    return null;
  }
  return options
    .filter((option) => option.toLowerCase().includes(term))
    .map((option) => ({ value: option, label: option }));
}
