import { Background } from "@/components/primitives/background";
import { notFound } from "next/navigation";

import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { Text } from "@/components/primitives/text";
import {
  CHECK_IN_OPTIONS,
  FENCER_PAGE_SIZE,
  GENDER_OPTIONS,
  optionLabel,
  parseAdminFencerFilters,
  parseFencerFilters,
} from "@/features/competitor/lib/fencer-filters";
import { AddFencerSheet } from "@/features/competitor/components/add-fencer-sheet";
import { AdminFencerFilterSheet } from "@/features/competitor/components/admin-fencer-filter-sheet";
import { getCompetitors } from "@/features/competitor/services/get-competitors";
import { getEvent } from "@/features/event/services/get-event";
import { SearchForm } from "@/features/tournament/components/search-form";
import { getTournamentRole } from "@/features/tournament/services/get-tournament-role";
import { readStringParam } from "@/lib/search-params";

import { EditModeLink } from "@/features/tournament/components/edit-mode-link";
import { EventFencerList } from "@/features/competitor/components/event-fencer-list";

export default async function AdminEventFencersTab({
  params,
  searchParams,
}: PageProps<"/admin/tournaments/[tournamentId]/events/[eventId]/fencers">) {
  const [{ tournamentId, eventId }, query] = await Promise.all([params, searchParams]);
  const [role, event] = await Promise.all([getTournamentRole(tournamentId), getEvent(eventId)]);
  if (!event) {
    notFound();
  }
  const eventOption = { id: event.id, name: event.name };
  const canManage = role === "admin";
  const editing = canManage && readStringParam(query, "edit") === "1";

  const { search, team, rating, gender } = parseFencerFilters(query);
  const { checkedIn, birthdate, division } = parseAdminFencerFilters(query);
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
    <div className="flex flex-col gap-4">
      <Background version={6} className="opacity-25" />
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

      {canManage && (
        <div className="flex gap-3">
          <AddFencerSheet tournamentId={tournamentId} events={[eventOption]} fixedEvent={eventOption} />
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
    </div>
  );
}
