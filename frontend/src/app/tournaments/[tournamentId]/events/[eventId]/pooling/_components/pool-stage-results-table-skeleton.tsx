import { Skeleton } from "@/components/primitives/skeleton";

const ROWS = Array.from({ length: 8 }, (_, index) => index);

export function PoolStageResultsTableSkeleton() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[12px] border border-outline bg-card">
      <div className="flex gap-4 bg-blue-lightest px-3 py-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
      </div>
      <ul className="divide-y divide-outline border-t border-outline">
        {ROWS.map((index) => (
          <li key={index} className="flex items-center gap-3 px-2 py-3">
            <Skeleton className="h-4 w-4 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-3 w-24 max-w-full" />
            </div>
            <Skeleton className="size-3 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-20 shrink-0" />
          </li>
        ))}
      </ul>
    </div>
  );
}
