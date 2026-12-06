import { Text } from "@/components/primitives/text";

import { RankingList } from "./_components/ranking-list";
import { getEventResults } from "./_services/get-event-results";

export default async function ResultsTab({
  params,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/results">) {
  const { eventId } = await params;
  const { data, total, limit } = await getEventResults(eventId);

  if (data.length === 0) {
    return <Text variant="muted">Results appear once a stage ends.</Text>;
  }

  return (
    <RankingList
      results={data}
      total={total}
      pageSize={limit}
      eventId={eventId}
    />
  );
}
