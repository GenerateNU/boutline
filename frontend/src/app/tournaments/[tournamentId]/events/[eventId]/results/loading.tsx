import { ListCardSkeleton } from "@/components/primitives/list-card-skeleton";
import { Skeleton } from "@/components/primitives/skeleton";
import { ResultsSurface } from "./_components/results-surface";

export default function ResultsTabLoading() {
  return (
    <ResultsSurface>
      <span role="status" className="sr-only">
        Loading results
      </span>
      <div aria-hidden className="flex flex-col gap-3">
        <Skeleton className="h-5 w-24" />
        <ul className="flex flex-col gap-3">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index}>
              <ListCardSkeleton badge />
            </li>
          ))}
        </ul>
      </div>
    </ResultsSurface>
  );
}
