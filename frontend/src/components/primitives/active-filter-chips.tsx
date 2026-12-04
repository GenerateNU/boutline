"use client";

import { cn } from "cn";

import { Chip } from "@/components/primitives/chip";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";

interface ActiveFilter {
  // A chip backed by more than one param (e.g. a radius and its label) clears
  // them all together, since they only mean anything as a group.
  param: string | string[];
  name: string;
  value?: string;
}

interface ActiveFilterChipsProps {
  filters: ActiveFilter[];
  className?: string;
}

function ActiveFilterChips({ filters, className }: ActiveFilterChipsProps) {
  const { setFilters } = useTournamentFilters();
  const active = filters
    .filter((filter) => filter.value)
    .map((filter) => ({ ...filter, params: Array.isArray(filter.param) ? filter.param : [filter.param] }));

  if (active.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Active filters" className={cn("flex flex-wrap gap-2", className)}>
      {active.map(({ params, name, value }) => (
        <li key={params[0]}>
          <Chip
            onDismiss={() => setFilters(Object.fromEntries(params.map((key) => [key, undefined])))}
            dismissLabel={`Remove ${name}: ${value}`}
          >
            {name}: {value}
          </Chip>
        </li>
      ))}
    </ul>
  );
}

export { ActiveFilterChips };
