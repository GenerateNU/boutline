import { Text } from "@/components/primitives/text";
import { TimeGroup } from "@/components/primitives/time-group";
import { EventCard } from "@/features/event/components/event-card";
import { getCompetitors } from "@/features/competitor/services/getCompetitors";
import { EventFilterSheet } from "@/features/event/components/event-filter-sheet";
import {
  eventFilterChips,
  matchesEventFilters,
  parseEventFilters,
} from "@/features/event/lib/event-filters";
import { getEvents } from "@/features/event/services/getEvents";
import { TournamentEvent } from "@/features/event/types/event";
import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { CalendarButton } from "@/features/tournament/components/calendar-button";
import { SearchForm } from "@/features/tournament/components/search-form";
import { fitsOnePage } from "@/features/tournament/lib/strip-days";
import { WeekStrip } from "@/features/tournament/components/week-strip";
import {
  eventDay,
  eventDays,
  formatTimeLabel,
  scheduleForDay,
  selectEventDay,
} from "@/lib/event-schedule";
import { optionalRequest } from "@/services/optional-request";
import { readStringParam } from "@/lib/search-params";

const STRIP_DAYS = 4;

interface EventItemsProps {
  events: TournamentEvent[];
  competitorCounts: Map<string, number>;
}

function EventItems({ events, competitorCounts }: EventItemsProps) {
  return events.map((event) => (
    <li key={event.id}>
      <EventCard event={event} competitorCount={competitorCounts.get(event.id) ?? null} />
    </li>
  ));
}

// Only the total is needed, so ask for a single row.
async function competitorCount(tournamentId: string, eventId: string) {
  const { total } = await getCompetitors(tournamentId, 1, 0, { eventId });
  return [eventId, total] as const;
}

export default async function EventsTab({
  params,
  searchParams,
}: PageProps<"/tournaments/[tournamentId]/events">) {
  // params and searchParams are both Promises in Next 15+. Promise.all awaits
  // them in parallel, and the array destructuring unpacks the two results.
  const [{ tournamentId }, query] = await Promise.all([params, searchParams]);

  const search = readStringParam(query, "q");
  const requestedDay = readStringParam(query, "date");
  const filters = parseEventFilters(query);
  const chips = eventFilterChips(filters);
  const basePath = `/tournaments/${tournamentId}/events`;

  const events = await getEvents(tournamentId);

  const filteredEvents = events.filter((event) => matchesEventFilters(event, filters));
  const days = eventDays(filteredEvents);
  const selectedDay = selectEventDay(days, requestedDay, eventDay(new Date().toISOString()));
  const groups = scheduleForDay(filteredEvents, selectedDay, search);
  const shownEvents = groups.flatMap((group) => group.events);
  const counts = await Promise.all(
    shownEvents.map((event) => optionalRequest(competitorCount(tournamentId, event.id))),
  );
  const competitorCounts = new Map(counts.filter((entry) => entry !== null));

  function emptyMessage() {
    if (events.length === 0) {
      return "No events have been added to this tournament yet.";
    }
    return "No events match your search or filters.";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <SearchForm action={basePath} label="Search events" placeholder="Search events" defaultValue={search} />
        <EventFilterSheet />
      </div>
      <ActiveFilterChips filters={chips} />

      {selectedDay && (
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <WeekStrip
              surface="light"
              defaultDay={selectedDay}
              days={days}
              maxVisibleDays={STRIP_DAYS}
            />
          </div>
          {!fitsOnePage(days, STRIP_DAYS) && (
            <CalendarButton
              submitLabel="Show Events"
              onlyEventDays
              defaultDay={selectedDay}
              eventDays={days}
            />
          )}
        </div>
      )}

      {groups.length === 0 && <Text variant="muted">{emptyMessage()}</Text>}
      {groups.map(({ startTime, events: grouped }) => (
        <TimeGroup key={startTime ?? "tbc"} title={startTime ? formatTimeLabel(startTime) : "Time TBC"}>
          <EventItems events={grouped} competitorCounts={competitorCounts} />
        </TimeGroup>
      ))}
    </div>
  );
}
