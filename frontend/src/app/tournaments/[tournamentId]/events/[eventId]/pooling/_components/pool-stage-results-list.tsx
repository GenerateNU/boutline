"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import { QueryParams } from "@/services/query-params";

import { listPoolStageResults } from "../_services/list-pool-stage-results";
import { POOL_STAGE_RESULT_PAGE_SIZE } from "../_services/pool-stage-result-query";
import { PoolStageResult, PoolStageResultList } from "../_types/pool-stage-result";

import { PoolStageResultsTable } from "./pool-stage-results-table";

interface PoolStageResultsListProps {
  eventId: string;
  page: PoolStageResultList;
  // Params of `page`.
  params: QueryParams;
}

function withoutDuplicates(results: PoolStageResult[]): PoolStageResult[] {
  const seen = new Set<string>();
  return results.filter((result) => !seen.has(result.competitor_id) && seen.add(result.competitor_id));
}

export function PoolStageResultsList({ eventId, page, params }: PoolStageResultsListProps) {
  const { items: loaded, ...end } = useInfiniteList(page.data, page.total, async (offset) => {
    const { data } = await listPoolStageResults(eventId, params, POOL_STAGE_RESULT_PAGE_SIZE, offset);
    return data;
  });

  const items = withoutDuplicates(loaded);

  return (
    <div className="flex flex-col gap-2">
      <PoolStageResultsTable results={items} statuses={page.options.statuses} />
      <InfiniteListEnd {...end} endLabel={`All ${items.length} fencers shown`} />
    </div>
  );
}
