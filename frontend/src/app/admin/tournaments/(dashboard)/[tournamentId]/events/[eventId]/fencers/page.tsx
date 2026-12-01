import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { Text } from "@/components/primitives/text";
import {
  FENCER_PAGE_SIZE,
  GENDER_OPTIONS,
  optionLabel,
  parseFencerFilters,
} from "@/features/competitor/lib/fencer-filters";
import { getCompetitors } from "@/features/competitor/services/getCompetitors";
import { SearchForm } from "@/features/tournament/components/search-form";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { readStringParam } from "@/lib/search-params";

import { EditModeLink } from "../_components/edit-mode-link";
import { AddFencerSheet } from "./_components/add-fencer-sheet";
import { EventFencerFilterSheet } from "./_components/event-fencer-filter-sheet";
import { EventFencerList } from "./_components/event-fencer-list";
import { parseBirthdateFilter } from "./_lib/birthdate-filter";
import { CHECK_IN_OPTIONS, parseCheckInFilter } from "./_lib/check-in-filter";
import { DIVISION_CHOICES } from "./_lib/division-choices";

export default async function AdminEventFencersTab({
  params,
  searchParams,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/fencers">) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const role = await getTournamentRole(tournamentId);
  const canManage = role === "admin";
  const editing = canManage && readStringParam(query, "edit") === "1";

  const { search, team, rating, gender } = parseFencerFilters(query);
  const checkedIn = parseCheckInFilter(readStringParam(query, "checkedIn"));
  const birthdate = parseBirthdateFilter(readStringParam(query, "birthdate"));
  const divisionParam = readStringParam(query, "division");
  const division = DIVISION_CHOICES.includes(divisionParam) ? divisionParam : undefined;
  const source = { tournamentId, eventId, query: search, team, rating, gender, birthdate, division, checkedIn };
  const { data, total, limit } = await getCompetitors(tournamentId, FENCER_PAGE_SIZE, 0, source);

  const basePath = `/admin/tournaments/${tournamentId}/events/${eventId}/fencers`;
  const activeFilters = [
    { param: "team", name: "Club", value: team },
    { param: "rating", name: "Rating", value: rating },
    { param: "gender", name: "Gender", value: gender && optionLabel(GENDER_OPTIONS, gender) },
    { param: "birthdate", name: "Birth date", value: birthdate },
    { param: "division", name: "Division", value: division },
    { param: "checkedIn", name: "Check in", value: checkedIn && optionLabel(CHECK_IN_OPTIONS, checkedIn) },
  ];
  const filteredMessage = activeFilters.some((filter) => filter.value)
    ? "No fencers match these filters."
    : "No fencers have entered this event yet.";
  const emptyMessage = search ? `No fencers match “${search}”.` : filteredMessage;

  return (
    <>
      <div className="flex items-center gap-2.5">
        <SearchForm
          action={basePath}
          label="Search fencers"
          placeholder="Search fencers"
          defaultValue={search}
          suggest={{ tournamentId, sources: [{ kind: "fencers", href: basePath }] }}
        />
        <EventFencerFilterSheet tournamentId={tournamentId} />
      </div>

      <ActiveFilterChips filters={activeFilters} />

      {canManage && (
        <div className="flex gap-3">
          {!editing && <AddFencerSheet eventId={eventId} />}
          <EditModeLink editing={editing} path={basePath} searchParams={query} />
        </div>
      )}

      {data.length > 0 ? (
        <EventFencerList
          // A new list per filter, so a page still loading for the old filter can't be appended.
          key={JSON.stringify(source)}
          competitors={data}
          total={total}
          pageSize={limit}
          query={source}
          editing={editing}
        />
      ) : (
        <Text variant="muted">{emptyMessage}</Text>
      )}
    </>
  );
}
