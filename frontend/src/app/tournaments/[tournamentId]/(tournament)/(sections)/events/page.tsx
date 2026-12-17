import { Text } from "@/components/primitives/text";
import { TimeGroup } from "@/components/primitives/time-group";
import { EventCard } from "@/features/event/components/event-card";
import { EventFilterSheet } from "@/features/event/components/event-filter-sheet";
import {
  eventFilterChips,
  matchesEventFilters,
  parseEventFilters,
} from "@/features/event/lib/event-filters";
import { getEvents } from "@/features/event/services/get-events";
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
} from "@/features/event/lib/event-schedule";
import { readStringParam } from "@/lib/search-params";
import { STRIP_DAYS } from "@/features/event/constants";

interface EventItemsProps {
  events: TournamentEvent[];
}

function EventItems({ events }: EventItemsProps) {
  return events.map((event) => (
    <li key={event.id}>
      <EventCard event={event} competitorCount={event.competitor_count} />
    </li>
  ));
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

  function emptyMessage() {
    if (events.length === 0) {
      return "No events have been added to this tournament yet.";
    }
    return "No events match your search or filters.";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
        <SearchForm action={basePath} label="Search events" placeholder="Search events" defaultValue={search} />
        <EventFilterSheet />
      </div>
      <ActiveFilterChips filters={chips} />

      {selectedDay && (
        <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-1">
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
          <EventItems events={grouped} />
        </TimeGroup>
      ))}
    </div>
  );
}
