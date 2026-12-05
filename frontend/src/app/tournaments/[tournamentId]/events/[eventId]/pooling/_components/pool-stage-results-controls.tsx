"use client";

import { SearchBar } from "@/components/primitives/search-bar";

import type { PoolStageResult, PoolStageResultFilters } from "../_types/pool-stage-result";

import { PoolStageResultsFilterSheet } from "./pool-stage-results-filter-sheet";

interface PoolStageResultsControlsProps {
  results: PoolStageResult[];
  search: string;
  onSearchChange: (search: string) => void;
  filters: PoolStageResultFilters;
  onFiltersChange: (filters: PoolStageResultFilters) => void;
}

// Shared with the skeleton, which renders these live before the results arrive.
export function PoolStageResultsControls({
  results,
  search,
  onSearchChange,
  filters,
  onFiltersChange,
}: PoolStageResultsControlsProps) {
  return (
    <div className="flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
      <SearchBar
        type="search"
        aria-label="Search pool results"
        placeholder="Search pool results"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        className="flex-1"
      />
      <PoolStageResultsFilterSheet results={results} filters={filters} onApply={onFiltersChange} />
    </div>
  );
}
