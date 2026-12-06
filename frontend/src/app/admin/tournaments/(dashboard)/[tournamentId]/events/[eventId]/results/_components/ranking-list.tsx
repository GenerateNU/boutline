"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";

import { listEventResults } from "../_services/list-event-results";
import type { EventResult } from "../_types/event-result";
import { RankingRow } from "./ranking-row";

interface RankingListProps {
  results: EventResult[];
  total: number;
  pageSize: number;
  eventId: string;
}

function RankingList({ results, total, pageSize, eventId }: RankingListProps) {
  const { items, ...end } = useInfiniteList(results, total, async (offset) => {
    const { data } = await listEventResults(eventId, pageSize, offset);
    return data;
  });

  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((result) => (
          <li key={result.competitor_id}>
            <RankingRow result={result} />
          </li>
        ))}
      </ul>
      <InfiniteListEnd {...end} endLabel={`All ${items.length} fencers shown`} />
    </>
  );
}

export { RankingList };
