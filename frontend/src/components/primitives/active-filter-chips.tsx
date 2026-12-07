"use client";

import { ActiveFilter, FilterChips } from "@/components/primitives/filter-chips";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";

interface ActiveFilterChipsProps {
  filters: ActiveFilter[];
  className?: string;
}

// URL-backed filters.
function ActiveFilterChips({ filters, className }: ActiveFilterChipsProps) {
  const { setFilters } = useTournamentFilters();

  return (
    <FilterChips filters={filters} onRemove={(param) => setFilters({ [param]: undefined })} className={className} />
  );
}

export { ActiveFilterChips };
