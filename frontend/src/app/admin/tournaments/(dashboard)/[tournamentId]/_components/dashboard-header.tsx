import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";

import { BackButton } from "@/components/primitives/back-button";
import { Text } from "@/components/primitives/text";
import { TournamentStatusBadge } from "@/features/tournament/components/tournament-status-badge";
import type { Tournament } from "@/features/tournament/types/tournament";
import { tournamentLocation } from "@/features/tournament/lib/tournament-location";
import { pluralize } from "@/lib/pluralize";

import { UnfinishedBouts } from "../_services/get-unfinished-bouts";
import { JoinCode } from "./join-code";
import { TournamentStatusAction } from "./tournament-status-action";

interface DashboardHeaderProps {
  tournament: Tournament;
  dates: string | null;
  isAdmin: boolean;
  hasEvents: boolean;
  eventsWithoutPools: number;
  unfinishedBouts?: UnfinishedBouts | null;
}

function startBlockedReason(hasEvents: boolean, eventsWithoutPools: number) {
  if (!hasEvents) {
    return "Add an event before starting.";
  }
  if (eventsWithoutPools > 0) {
    return `Add pools to every event before starting. ${eventsWithoutPools} ${pluralize(eventsWithoutPools, "event")} ${pluralize(eventsWithoutPools, "has", "have")} none.`;
  }
  return undefined;
}

export function DashboardHeader({
  tournament,
  dates,
  isAdmin,
  hasEvents,
  eventsWithoutPools,
  unfinishedBouts,
}: DashboardHeaderProps) {
  const location = tournamentLocation(tournament);

  return (
    <header className="mx-auto flex w-full max-w-mobile flex-col gap-2 px-4 pt-4 pb-6 font-manrope lg:max-w-none lg:px-10">
      <BackButton href="/admin/tournaments" className="self-start">
        All tournaments
      </BackButton>
      <div className="flex items-center justify-between gap-2">
        <Text variant="caption">Tournament Management Dashboard</Text>
        <TournamentStatusBadge status={tournament.status} admin />
      </div>
      <Text as="h1" variant="title" className="uppercase">
        {tournament.name}
      </Text>
      {(dates || location) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {dates && (
            <Text variant="caption" className="flex items-center gap-1">
              <CalendarTodayOutlined className="size-4 shrink-0" aria-hidden />
              {dates}
            </Text>
          )}
          {location && (
            <Text variant="caption" className="flex items-center gap-1">
              <LocationOnOutlined className="size-4 shrink-0" aria-hidden />
              {location}
            </Text>
          )}
        </div>
      )}
      {tournament.visibility === "private" && <JoinCode code={tournament.code} />}
      {isAdmin && tournament.status !== "ended" && (
        <TournamentStatusAction
          key={tournament.status}
          tournamentId={tournament.id}
          action={tournament.status === "pending" ? "start" : "complete"}
          blockedReason={
            tournament.status === "pending" ? startBlockedReason(hasEvents, eventsWithoutPools) : undefined
          }
          unfinishedBouts={unfinishedBouts}
        />
      )}
    </header>
  );
}
