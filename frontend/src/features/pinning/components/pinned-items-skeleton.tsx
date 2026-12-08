import { ListCardSkeleton } from "@/components/primitives/list-card-skeleton";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { PINNED_SECTION_TITLES, PinnedTab, pinnedSections } from "@/features/pinning/services/pinned-tab";

const FENCER_CARDS = Array.from({ length: 3 }, (_, index) => index);

function FencerCardsSkeleton() {
  return (
    <ul aria-hidden className="flex flex-col gap-3">
      {FENCER_CARDS.map((index) => (
        <li key={index}>
          <ListCardSkeleton badge />
        </li>
      ))}
    </ul>
  );
}

interface PinnedItemsSkeletonProps {
  tab: PinnedTab;
}

// The tab bar is live above it, so only the active tab's sections shimmer here.
function PinnedItemsSkeleton({ tab }: PinnedItemsSkeletonProps) {
  return (
    <div className="flex flex-col gap-10">
      <span role="status" className="sr-only">
        Loading pins
      </span>
      {pinnedSections(tab).map((kind) => (
        <section key={kind} className="flex flex-col gap-3">
          <Text as="h2" variant="title">
            {PINNED_SECTION_TITLES[kind]}
          </Text>
          {kind === "fencers" ? (
            <FencerCardsSkeleton />
          ) : (
            <Skeleton className="h-4 w-40" />
          )}
        </section>
      ))}
    </div>
  );
}

export { PinnedItemsSkeleton };
