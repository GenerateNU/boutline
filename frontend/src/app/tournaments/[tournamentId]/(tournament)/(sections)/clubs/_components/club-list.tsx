"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { ClubCard } from "@/features/competitor/components/club-card";
import { listTeams } from "@/features/competitor/services/list-teams";
import { PinnedFirstList } from "@/features/pinning/components/pinned-first-list";
import { Team } from "@/features/competitor/types/competitor";
import { useInfiniteList } from "@/hooks/use-infinite-list";

interface ClubListProps {
  tournamentId: string;
  clubs: Team[];
  total: number;
  pageSize: number;
  search: string;
}

// Pinned clubs lead among the pages loaded so far.
function ClubList({ tournamentId, clubs, total, pageSize, search }: ClubListProps) {
  const { items, ...end } = useInfiniteList(clubs, total, async (offset) => {
    const { data } = await listTeams(tournamentId, pageSize, offset, search);
    return data;
  });

  return (
    <div className="flex flex-col gap-3">
      <PinnedFirstList
        className="flex flex-col gap-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-4"
        entries={items.map(({ name }) => ({
          key: name,
          label: name,
          pin: { kind: "club", item: { tournamentId, name } },
          node: <ClubCard name={name} tournamentId={tournamentId} />,
        }))}
      />
      <InfiniteListEnd {...end} endLabel={`All ${items.length} clubs shown`} />
    </div>
  );
}

export { ClubList };
