import { Button } from "@/components/primitives/button";
import { SegmentedButton, SegmentedButtonItem } from "@/components/primitives/segmented-button";
import { Skeleton } from "@/components/primitives/skeleton";

import { VIEW_ITEM_CLASS } from "@/features/pool/components/pool-card";
import { PoolTableSkeleton } from "./pool-table-skeleton";

const CARDS = Array.from({ length: 3 }, (_, index) => index);

export function PoolCardsSkeleton() {
  return (
    <ul aria-hidden className="flex flex-col gap-6 lg:grid lg:grid-cols-3">
      {CARDS.map((index) => (
        <li
          key={index}
          className="flex flex-col gap-4 rounded-[12px] border border-outline bg-card p-4 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 flex-1" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="size-6 rounded-full" />
          </div>
          <SegmentedButton type="single" value="bouts" disabled className="flex w-full rounded-md border-blue">
            <SegmentedButtonItem value="bouts" className={VIEW_ITEM_CLASS}>
              Bouts
            </SegmentedButtonItem>
            <SegmentedButtonItem value="standings" className={VIEW_ITEM_CLASS}>
              Standings
            </SegmentedButtonItem>
          </SegmentedButton>
          <PoolTableSkeleton />
          <Button variant="outline" disabled className="w-full">
            View pool
          </Button>
        </li>
      ))}
    </ul>
  );
}
