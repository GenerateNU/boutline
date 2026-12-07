import { BackButton } from "@/components/primitives/back-button";
import { SessionWatcher } from "@/features/auth/components/session-watcher";

import { Scoreboard } from "./_components/scoreboard";

interface RefereeViewPageProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/bout/[boutId]/referee"> {}

export default async function RefereeViewPage({ params }: RefereeViewPageProps) {
  const { tournamentId, eventId, boutId } = await params;

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <SessionWatcher />
      <BackButton href={`/admin/tournaments/${tournamentId}/events/${eventId}`} className="self-start">
        Pools
      </BackButton>
      <Scoreboard boutId={boutId} eventId={eventId} />
    </div>
  );
}
