import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";

const ROWS = Array.from({ length: 3 }, (_, index) => index);

export function ScoreHistorySkeleton() {
  return (
    <section className="flex flex-col gap-3 rounded-[12px] border border-outline bg-card p-4 shadow-sm">
      <span role="status" className="sr-only">
        Loading score history
      </span>
      <Text as="h2" variant="subtitle" className="uppercase">
        Score history
      </Text>
      <ul aria-hidden className="flex flex-col divide-y divide-outline">
        {ROWS.map((index) => (
          <li key={index} className="py-2">
            <Skeleton className="h-5 w-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
