import { notFound } from "next/navigation";

import { Text } from "@/components/primitives/text";
import { hasTableauBegun } from "@/features/direct-elimination/lib/has-tableau-begun";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { RankingList } from "@/features/event-result/components/ranking-list";
import { getEventResults } from "@/features/event-result/services/get-event-results";

interface ResultsTabProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/results"> {}

export default async function ResultsTab({ params }: ResultsTabProps) {
  const { eventId } = await params;
  const [directElimination, results] = await Promise.all([
    getEventDirectElimination(eventId),
    getEventResults(eventId),
  ]);
  if (!hasTableauBegun(directElimination)) {
    notFound();
  }

  return (
    <>
      <Text as="h2" variant="title">
        Results
      </Text>
      {results.length === 0 ? (
        <Text variant="muted">Results appear once a stage ends.</Text>
      ) : (
        <RankingList results={results} />
      )}
    </>
  );
}
