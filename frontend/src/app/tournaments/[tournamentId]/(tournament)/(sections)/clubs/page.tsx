import { Text } from "@/components/primitives/text";
import { ClubFilterSheet } from "@/features/competitor/components/club-filter-sheet";
import { getTeams } from "@/features/competitor/services/getTeams";
import { SearchForm } from "@/features/tournament/components/search-form";
import { readStringParam } from "@/lib/search-params";

import { ClubList } from "./_components/club-list";

const PAGE_SIZE = 20;

export default async function ClubsTab({
  params,
  searchParams,
}: PageProps<"/tournaments/[tournamentId]/clubs">) {
  const [{ tournamentId }, query] = await Promise.all([params, searchParams]);

  const search = readStringParam(query, "q");
  const basePath = `/tournaments/${tournamentId}/clubs`;

  const { data, total, limit } = await getTeams(tournamentId, PAGE_SIZE, 0, search);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm
          action={basePath}
          label="Search clubs"
          placeholder="Search clubs"
          defaultValue={search}
          suggest={{
            tournamentId,
            sources: [
              { kind: "fencers", href: `/tournaments/${tournamentId}/fencers` },
              { kind: "clubs", href: basePath },
            ],
          }}
        />
        <ClubFilterSheet />
      </div>

      {data.length === 0 ? (
        <Text variant="muted">
          {search
            ? `No clubs match “${search}”.`
            : "No clubs are competing in this tournament yet."}
        </Text>
      ) : (
        <ClubList tournamentId={tournamentId} clubs={data} total={total} pageSize={limit} search={search} />
      )}
    </div>
  );
}
