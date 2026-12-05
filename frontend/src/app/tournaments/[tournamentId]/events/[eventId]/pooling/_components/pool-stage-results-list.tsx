"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import { QueryParams } from "@/services/query-params";

import { listPoolStageResults } from "../_services/list-pool-stage-results";
import { POOL_STAGE_RESULT_PAGE_SIZE } from "../_services/pool-stage-result-query";
import { PoolStageResultList } from "../_types/pool-stage-result";

import { PoolStageResultsTable } from "./pool-stage-results-table";

interface PoolStageResultsListProps {
  eventId: string;
  page: PoolStageResultList;
  // Params of `page`.
  params: QueryParams;
}

export function PoolStageResultsList({ eventId, page, params }: PoolStageResultsListProps) {
  const { items, ...end } = useInfiniteList(page.data, page.total, async (offset) => {
    const { data } = await listPoolStageResults(eventId, params, POOL_STAGE_RESULT_PAGE_SIZE, offset);
    return data;
  });

  return (
    <div className="flex flex-col gap-2">
      <PoolStageResultsTable results={items} statuses={page.options.statuses} />
      <InfiniteListEnd {...end} endLabel={`All ${items.length} fencers shown`} />
    </div>
  );
}
