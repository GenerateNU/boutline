"use client";

import { LastUpdated } from "@/components/primitives/last-updated";
import { ListError } from "@/components/primitives/list-error";

import { usePoolStageResults } from "@/features/pool-stage/hooks/use-pool-stage-results";
import { PoolStageResultList } from "@/features/pool-stage/types/pool-stage-result";

import { PoolStageResultsControls } from "./pool-stage-results-controls";
import { PoolStageResultsTable } from "./pool-stage-results-table";
import { RefetchingResults } from "./refetching-results";

interface PoolStageResultsProps {
  initial: PoolStageResultList;
  eventId: string;
  // Drawn between the controls and the table, for the admin dashboard's Confirm Pool Results.
  actions?: React.ReactNode;
}

export function PoolStageResults({ initial, eventId, actions }: PoolStageResultsProps) {
  const { search, setSearch, filters, setFilters, shown, filtered, error, updatedAt, failing, retry } =
    usePoolStageResults(eventId, initial);

  let content: React.ReactNode;
  if (error) {
    content = <ListError error={error} retry={retry} />;
  } else {
    content = (
      <>
        <LastUpdated updatedAt={updatedAt} failing={failing} />
        <RefetchingResults refetching={shown.stale} label="Loading pool results">
          {shown.page.data.length === 0 ? (
            <p className="text-sm text-neutral-secondary">
              {filtered ? "No fencers match your search or filters." : "No pool results yet."}
            </p>
          ) : (
            <PoolStageResultsTable results={shown.page.data} statuses={shown.page.options.statuses} />
          )}
        </RefetchingResults>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PoolStageResultsControls
        options={shown.page.options}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
      />
      {actions}
      {content}
    </div>
  );
}
