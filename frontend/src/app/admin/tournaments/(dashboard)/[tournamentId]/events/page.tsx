import { format } from "date-fns";
import Link from "next/link";

import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { Button } from "@/components/primitives/button";
import { Text } from "@/components/primitives/text";
import { getCompetitors } from "@/features/competitor/services/getCompetitors";
import { EventFilterSheet } from "@/features/event/components/event-filter-sheet";
import {
  eventFilterChips,
  matchesEventFilters,
  parseEventFilters,
} from "@/features/event/lib/event-filters";
import { getEvents } from "@/features/event/services/getEvents";
import { SearchForm } from "@/features/tournament/components/search-form";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { eventDay, eventDays, searchEvents } from "@/lib/event-schedule";
import { readStringParam } from "@/lib/search-params";
import { optionalRequest } from "@/services/optional-request";

import { AdminEventCard } from "./_components/admin-event-card";

// Ask for a single row because only the total is needed.
async function competitorCount(tournamentId: string, eventId: string) {
  const competitors = await optionalRequest(getCompetitors(tournamentId, 1, 0, { eventId }));
  return competitors && ([eventId, competitors.total] as const);
}

export default async function EventsTab({
  params,
  searchParams,
}: PageProps<"/admin/tournaments/[tournamentId]/events">) {
  const [{ tournamentId }, query] = await Promise.all([params, searchParams]);

  const search = readStringParam(query, "q");
  const filters = parseEventFilters(query);
  // The filter sheet's date picker; this tab has no week strip, so it narrows the list like any filter.
  const date = parseDateParam(readStringParam(query, "date"));
  const day = date && formatDateParam(date);
  const chips = [
    ...eventFilterChips(filters),
    { param: "date", name: "Date", value: date && format(date, "MMM d") },
  ];
  const basePath = `/admin/tournaments/${tournamentId}/events`;

  const [events, role] = await Promise.all([getEvents(tournamentId), getTournamentRole(tournamentId)]);
  // The layout lets referees in to look; only admins get edit mode.
  const canEdit = role === "admin";
  const editing = canEdit && readStringParam(query, "edit") === "1";

  // Toggling edit mode keeps the search and filters; only `edit` changes.
  const toggleParams = new URLSearchParams(
    Object.entries(query).flatMap(([key, value]) =>
      key === "edit" || value === undefined ? [] : [value].flat().map((v) => [key, v]),
    ),
  );
  if (!editing) {
    toggleParams.set("edit", "1");
  }
  const toggleQuery = toggleParams.toString();
  const toggleHref = toggleQuery ? `${basePath}?${toggleQuery}` : basePath;

  const shownEvents = searchEvents(
    events.filter(
      (event) =>
        matchesEventFilters(event, filters) &&
        (!day || (event.start_time !== null && eventDay(event.start_time) === day)),
    ),
    search,
  );
  const counts = await Promise.all(shownEvents.map((event) => competitorCount(tournamentId, event.id)));
  const competitorCounts = new Map(counts.filter((count) => count !== null));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <SearchForm action={basePath} label="Search events" placeholder="Search events" defaultValue={search} />
          <EventFilterSheet eventDays={eventDays(events)} />
        </div>
        <ActiveFilterChips filters={chips} />
      </div>

      {canEdit ? (
        <Button asChild variant="outline" size="sm" className="self-start">
          <Link href={toggleHref}>
            {editing ? "Exit Edit Mode" : "Edit Mode"}
          </Link>
        </Button>
      ) : null}

      {shownEvents.length === 0 ? (
        <Text variant="muted">
          {events.length === 0
            ? "No events have been added to this tournament yet."
            : "No events match your search or filters."}
        </Text>
      ) : (
        <ul className="flex flex-col gap-5">
          {shownEvents.map((event) => (
            <li key={event.id}>
              <AdminEventCard
                event={event}
                competitorCount={competitorCounts.get(event.id) ?? null}
                editing={editing}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
