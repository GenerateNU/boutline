import { cn } from "cn";

import { Skeleton } from "@/components/primitives/skeleton";

interface ListCardSkeletonProps {
  badge?: boolean;
  // The fencer row's club and country columns, shown in a wide @container.
  details?: boolean;
}

function ListCardSkeleton({ badge = false, details = false }: ListCardSkeletonProps) {
  return (
    <div className="flex items-center gap-2.5 rounded-[12px] border border-outline bg-card py-3.5 pr-3 pl-4 shadow-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-2/3 max-w-56" />
        <Skeleton className={cn("h-3 w-1/2 max-w-40", details && "@3xl:hidden")} />
      </div>
      {details && (
        <div className="hidden min-w-0 flex-[2] grid-cols-[1fr_6rem] items-center gap-4 @3xl:grid">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-6" />
        </div>
      )}
      {badge && <Skeleton className="h-5 w-10 shrink-0 rounded-sm" />}
      <Skeleton className="size-8 shrink-0 rounded-md" />
    </div>
  );
}

export { ListCardSkeleton };
export type { ListCardSkeletonProps };
