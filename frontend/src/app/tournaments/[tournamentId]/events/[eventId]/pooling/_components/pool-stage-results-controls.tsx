"use client";

import { FilterChips } from "@/components/primitives/filter-chips";
import { SearchBar } from "@/components/primitives/search-bar";

import { poolStageResultFilterChips, withoutPoolStageResultFilter } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_lib/pool-stage-result-filter-chips";
import { PoolStageResultFilters, PoolStageResultOptions } from "@/types/pool-stage-result";

import { PoolStageResultsFilterSheet } from "./pool-stage-results-filter-sheet";

interface PoolStageResultsControlsProps {
  options: PoolStageResultOptions;
  search: string;
  onSearchChange: (search: string) => void;
  filters: PoolStageResultFilters;
  onFiltersChange: (filters: PoolStageResultFilters) => void;
}

// Shared with the skeleton, which renders these live before the results arrive.
export function PoolStageResultsControls({
  options,
  search,
  onSearchChange,
  filters,
  onFiltersChange,
}: PoolStageResultsControlsProps) {
  return (
    <>
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
        <SearchBar
          type="search"
          aria-label="Search pool results"
          placeholder="Search pool results"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="flex-1"
        />
        <PoolStageResultsFilterSheet options={options} filters={filters} onApply={onFiltersChange} />
      </div>
      {/* 10px each side, like the tournament home. */}
      <FilterChips
        filters={poolStageResultFilterChips(filters)}
        onRemove={(param) => onFiltersChange(withoutPoolStageResultFilter(filters, param))}
        className="-my-1.5"
      />
    </>
  );
}
