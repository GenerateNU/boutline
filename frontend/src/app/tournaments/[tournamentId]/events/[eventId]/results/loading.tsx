import { Text } from "@/components/primitives/text";
import { RankingListSkeleton } from "@/features/event-result/components/ranking-list-skeleton";

export default function ResultsTabLoading() {
  return (
    <div className="flex flex-col gap-4">
      <Text as="h2" variant="title">
        Results
      </Text>
      <RankingListSkeleton />
    </div>
  );
}
