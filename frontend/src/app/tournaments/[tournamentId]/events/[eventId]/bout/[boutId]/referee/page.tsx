import { BackButton } from "@/components/primitives/back-button";
import { SessionWatcher } from "@/features/auth/components/session-watcher";

import { getBoutPoolId } from "@/features/scoring/services/get-bout-pool-id";
import { Scoreboard } from "@/features/scoring/components/scoreboard";

interface RefereeViewPageProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/bout/[boutId]/referee"> {}

export default async function RefereeViewPage({ params }: RefereeViewPageProps) {
  const { tournamentId, eventId, boutId } = await params;
  const poolId = await getBoutPoolId(boutId);
  const eventPath = `/admin/tournaments/${tournamentId}/events/${eventId}`;

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <SessionWatcher />
      <BackButton href={poolId ? `${eventPath}/pools/${poolId}` : `${eventPath}/tableau`} className="self-start">
        {poolId ? "Pool" : "Tableau"}
      </BackButton>
      <Scoreboard boutId={boutId} eventId={eventId} />
    </div>
  );
}
