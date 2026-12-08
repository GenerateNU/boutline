import { Section } from "@/components/primitives/section";
import { Skeleton } from "@/components/primitives/skeleton";

import { EditModeRowSkeleton } from "../../../../_components/edit-mode-row-skeleton";

const POOL_CARD_SKELETONS = Array.from({ length: 2 }, (_, index) => index);

export function AdminPoolsSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <p role="status" className="sr-only">
        Loading pools
      </p>
      <div className="flex flex-col gap-4">
        <EditModeRowSkeleton addLabels={["Add Pools"]} />
        <div aria-hidden className="flex flex-col gap-4 lg:grid lg:grid-cols-3">
          {POOL_CARD_SKELETONS.map((index) => (
            <Skeleton key={index} className="h-40 rounded-[12px]" />
          ))}
        </div>
      </div>
      <Section title="Pool stage">
        <Skeleton className="h-6 w-24 self-start rounded-full" />
      </Section>
    </div>
  );
}
