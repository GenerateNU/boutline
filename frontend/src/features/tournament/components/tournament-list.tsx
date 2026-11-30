"use client";

import { cn } from "cn";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { TimeGroup, TimeGroupList } from "@/components/primitives/time-group";
import { TournamentCard } from "@/features/tournament/components/tournament-card";
import { formatStartTime, groupByStartTime } from "@/features/tournament/lib/tournament-time-groups";
import { listTournaments } from "@/features/tournament/services/listTournaments";
import { Tournament, TournamentListFilters } from "@/features/tournament/types/tournament";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";

interface TournamentListProps {
  tournaments: Tournament[];
  total: number;
  pageSize: number;
  // The first page's filters, which every later page keeps.
  filters: TournamentListFilters;
  admin?: boolean;
  className?: string;
}

function TournamentList({ tournaments, total, pageSize, filters, admin, className }: TournamentListProps) {
  const { items, ...end } = useInfiniteList(tournaments, total, async (offset) => {
    const { data } = await listTournaments(pageSize, offset, filters);
    return data;
  });

  const cards = (list: Tournament[]) =>
    list.map((tournament) => (
      <li key={tournament.id}>
        <TournamentCard tournament={tournament} admin={admin} />
      </li>
    ));

  // A picked day splits every loaded card by start time, so a later page can add to
  // an earlier group. The admin home stays a phone column; only the public list
  // becomes a grid on desktop.
  let list: React.ReactNode;
  if (filters.date) {
    list = groupByStartTime(items).map(({ startTime, tournaments: group }) => (
      <TimeGroup
        key={startTime ?? "tbc"}
        title={startTime ? formatStartTime(startTime, filters.timeZone) : "Time TBC"}
      >
        {cards(group)}
      </TimeGroup>
    ));
  } else if (admin) {
    list = <ul className="flex flex-col gap-5">{cards(items)}</ul>;
  } else {
    list = <TimeGroupList className="gap-5">{cards(items)}</TimeGroupList>;
  }

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {list}
      <InfiniteListEnd {...end} endLabel={`All ${items.length} tournaments shown`} />
    </div>
  );
}

export { TournamentList };
