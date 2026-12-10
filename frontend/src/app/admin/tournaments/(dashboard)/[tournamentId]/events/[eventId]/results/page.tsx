import { Background } from "@/components/primitives/background";
import { Text } from "@/components/primitives/text";
import { RankingList } from "@/features/event-result/components/ranking-list";
import { getEventResults } from "@/features/event-result/services/get-event-results";

export default async function ResultsTab({
  params,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/results">) {
  const { eventId } = await params;
  const results = await getEventResults(eventId);

  if (results.length === 0) {
    return (
      <>
        <Background version={2} className="opacity-50" />
        <Text variant="muted">Results appear once a stage ends.</Text>
      </>
    );
  }

  return (
    <>
      <Background version={2} className="opacity-50" />
      <RankingList results={results} />
    </>
  );
}
