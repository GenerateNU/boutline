import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { Text } from "@/components/primitives/text";
import { AddFencerSheet } from "@/features/competitor/components/add-fencer-sheet";
import { AdminFencerFilterSheet } from "@/features/competitor/components/admin-fencer-filter-sheet";
import {
  CHECK_IN_OPTIONS,
  FENCER_PAGE_SIZE,
  GENDER_OPTIONS,
  optionLabel,
  parseAdminFencerFilters,
  parseFencerFilters,
} from "@/features/competitor/lib/fencer-filters";
import { getCompetitors } from "@/features/competitor/services/getCompetitors";
import { getEvents } from "@/features/event/services/getEvents";
import { SearchForm } from "@/features/tournament/components/search-form";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { readStringParam } from "@/lib/search-params";

import { EditModeLink } from "../_components/edit-mode-link";
import { FencerCheckInList } from "../_components/fencer-check-in-list";

export default async function FencersTab({
  params,
  searchParams,
}: PageProps<"/admin/tournaments/[tournamentId]/fencers">) {
  const [{ tournamentId }, query] = await Promise.all([params, searchParams]);
  const [role, events] = await Promise.all([getTournamentRole(tournamentId), getEvents(tournamentId)]);
  const isAdmin = role === "admin";
  const editing = isAdmin && readStringParam(query, "edit") === "1";

  const { search, team, rating, gender } = parseFencerFilters(query);
  const { checkedIn, birthdate, division } = parseAdminFencerFilters(query);
  const source = { tournamentId, query: search, team, rating, gender, birthdate, division, checkedIn };
  const { data, total, checkedIn: checkedInTotal, limit } = await getCompetitors(
    tournamentId,
    FENCER_PAGE_SIZE,
    0,
    source,
  );

  const basePath = `/admin/tournaments/${tournamentId}/fencers`;
  const activeFilters = [
    { param: "q", name: "Fencer", value: search },
    { param: "team", name: "Club", value: team },
    { param: "rating", name: "Rating", value: rating },
    { param: "gender", name: "Gender", value: gender && optionLabel(GENDER_OPTIONS, gender) },
    { param: "birthdate", name: "Birth date", value: birthdate },
    { param: "division", name: "Division", value: division },
    { param: "checkedIn", name: "Check in", value: checkedIn && optionLabel(CHECK_IN_OPTIONS, checkedIn) },
  ];
  let emptyMessage = "No fencers have entered this tournament yet.";
  if (activeFilters.some((filter) => filter.value)) {
    emptyMessage = "No fencers match these filters.";
  }
  if (search) {
    emptyMessage = `No fencers match “${search}”.`;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm
          action={basePath}
          label="Search fencers"
          placeholder="Search fencers"
          defaultValue={search}
          suggest={{ tournamentId, sources: [{ kind: "fencers", href: basePath }] }}
        />
        <AdminFencerFilterSheet tournamentId={tournamentId} />
      </div>

      <ActiveFilterChips filters={activeFilters} />

      {isAdmin && (
        <div className="flex gap-3">
          {!editing && (
            <AddFencerSheet tournamentId={tournamentId} events={events.map(({ id, name }) => ({ id, name }))} />
          )}
          <EditModeLink editing={editing} path={basePath} searchParams={query} />
        </div>
      )}

      {data.length > 0 ? (
        <FencerCheckInList
          // A new list per filter, so a page still loading for the old filter can't be appended.
          key={JSON.stringify(source)}
          competitors={data}
          total={total}
          checkedInTotal={checkedInTotal}
          pageSize={limit}
          query={source}
          editing={editing}
        />
      ) : (
        <Text variant="muted">{emptyMessage}</Text>
      )}
    </div>
  );
}
