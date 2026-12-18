"use client";

import { EventRow } from "@/features/event/components/event-row";
import { MockCountry } from "@/features/competitor/components/mock-country";
import { Modal } from "@/components/primitives/modal";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { listCompetitorEvents } from "@/features/competitor/services/list-competitor-events";
import { Competitor } from "@/features/competitor/types/competitor";
import { useLiveQuery } from "@/hooks/use-live-query";

const SKELETON_ROWS = [0, 1];

// Laid out like EventRow.
function FencerEventsSkeleton() {
  return (
    <>
      <span role="status" className="sr-only">
        Loading events
      </span>
      <ul aria-hidden className="divide-y divide-outline">
        {SKELETON_ROWS.map((index) => (
          <li key={index} className="flex items-center gap-3 py-3 pr-2 pl-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3.5 w-40" />
            </div>
            <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
            <Skeleton className="size-5 shrink-0" />
          </li>
        ))}
      </ul>
    </>
  );
}

// Fetched on mount, i.e. on each opening.
function useFencerEvents(fencer: Competitor) {
  const { value: events, error } = useLiveQuery(
    fencer.id,
    () => listCompetitorEvents(fencer.id),
    { poll: false },
  );
  return { events, error };
}

interface FencerEventsDialogProps {
  fencer: Competitor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function FencerEventsDialog({ fencer, open, onOpenChange }: FencerEventsDialogProps) {
  const { events, error } = useFencerEvents(fencer);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      // A long event list scrolls inside the dialog rather than off a short screen.
      className="max-h-[90dvh] overflow-y-auto"
      title={<span className="uppercase">{competitorName(fencer)}</span>}
      description={
        <span className="uppercase">
          {fencer.team || "No club"} &bull; <MockCountry />
        </span>
      }
    >
      <section className="flex flex-col gap-1">
        <Text as="h3" className="text-base">
          Events
        </Text>
        {error && (
          <p role="alert" className="text-sm text-red-dark">
            {error}
          </p>
        )}
        {!events && !error && <FencerEventsSkeleton />}
        {events && (
          <ul aria-label="Events" className="divide-y divide-outline">
            {events.map((event) => (
              <li key={event.id}>
                <EventRow
                  event={event}
                  withDate
                  // Opens Pools filtered to this fencer.
                  href={`/tournaments/${event.tournament_id}/events/${event.id}/pooling?fencer=${encodeURIComponent(competitorName(fencer))}`}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Modal>
  );
}

export { FencerEventsDialog };
