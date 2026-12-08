import { Skeleton } from "@/components/primitives/skeleton";

const RANKING_ROWS = Array.from({ length: 6 }, (_, index) => index);

function RankingListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Loading results
      </p>
      {RANKING_ROWS.map((index) => (
        <Skeleton key={index} className="h-18 rounded-[12px]" />
      ))}
    </div>
  );
}

export { RankingListSkeleton };
