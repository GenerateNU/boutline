"use client";

import { useParams } from "next/navigation";
import GroupOutlined from "@mui/icons-material/GroupOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";

import { BackButton } from "@/components/primitives/back-button";
import { Card } from "@/components/primitives/card";
import { Skeleton } from "@/components/primitives/skeleton";
import { TabPageOnly } from "@/components/primitives/tab-page-only";
import { Text } from "@/components/primitives/text";
import { EventFilterSheet } from "@/features/event/components/event-filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";

import { EditModeRowSkeleton } from "@/features/tournament/components/edit-mode-row-skeleton";
import { EventDashboardTabNav } from "@/features/event/components/event-dashboard-tab-nav";

const EVENT_CARDS = Array.from({ length: 3 }, (_, index) => index);

// Covers both the events list and the event layout below it, which fetches: an event draws
// its header and tabs while that loads, and each tab's own skeleton follows.
export default function EventsLoading() {
  const { tournamentId, eventId } = useParams<{ tournamentId: string; eventId?: string }>();

  if (!eventId) {
    return (
      <div className="flex flex-col gap-4">
        <span role="status" className="sr-only">
          Loading events
        </span>
        <div className="flex max-w-[calc(var(--container-mobile)-2rem)] items-center gap-2.5">
          <SearchForm
            action={`/admin/tournaments/${tournamentId}/events`}
            label="Search events"
            placeholder="Search events"
          />
          <EventFilterSheet eventDays={[]} />
        </div>
        <EditModeRowSkeleton addLabels={["Add Events"]} className="self-start" />
        <ul aria-hidden className="flex flex-col gap-4 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))]">
          {EVENT_CARDS.map((index) => (
            <li key={index}>
              <Card className="gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-5.5 w-20 shrink-0 rounded-full" />
                </div>
                <Skeleton className="h-10 w-full rounded-md" />
              </Card>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col pt-4">
      <p role="status" className="sr-only">
        Loading event
      </p>
      <TabPageOnly basePath={`/admin/tournaments/${tournamentId}/events/${eventId}`}>
        <div className="flex flex-col gap-2 pb-6 font-manrope">
          <BackButton href={`/admin/tournaments/${tournamentId}/events`} className="self-start">
            Events
          </BackButton>
          <div className="flex items-center justify-between gap-2">
            <Text variant="caption">Event Management Dashboard</Text>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Skeleton className="h-7 w-3/4 max-w-80" />
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <div className="flex items-center gap-1 text-neutral-secondary">
              <ScheduleOutlined className="size-4 shrink-0" aria-hidden />
              <Skeleton className="h-4 w-14" />
            </div>
            <div className="flex items-center gap-1 text-neutral-secondary">
              <GroupOutlined className="size-4 shrink-0" aria-hidden />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </div>
      </TabPageOnly>
      <EventDashboardTabNav />
    </div>
  );
}
