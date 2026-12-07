"use client";

import { useEffect, useState } from "react";

import { EventRow } from "@/app/tournaments/[tournamentId]/_components/event-row";
import { MockCountry } from "@/app/tournaments/[tournamentId]/_components/mock-country";
import { Modal } from "@/components/primitives/modal";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { listFencerEvents } from "@/features/competitor/services/listFencerEvents";
import { TournamentEvent } from "@/features/event/types/event";
import { Competitor } from "@/types/competitor";
import { errorMessage } from "@/utils/error-message";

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

interface FencerEventsState {
  fencerId: string;
  events: TournamentEvent[] | null;
  error: string | null;
}

// Fetched on open; tagged with the fencer so a stale reply never shows.
function useFencerEvents(tournamentId: string, fencer: Competitor) {
  const [settled, setSettled] = useState<FencerEventsState | null>(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const events = await listFencerEvents(tournamentId, fencer);
        if (!ignore) {
          setSettled({ fencerId: fencer.id, events, error: null });
        }
      } catch (caught) {
        if (!ignore) {
          setSettled({ fencerId: fencer.id, events: null, error: errorMessage(caught) });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [tournamentId, fencer]);

  return settled?.fencerId === fencer.id ? settled : { events: null, error: null };
}

interface FencerEventsDialogProps {
  tournamentId: string;
  fencer: Competitor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function FencerEventsDialog({ tournamentId, fencer, open, onOpenChange }: FencerEventsDialogProps) {
  const { events, error } = useFencerEvents(tournamentId, fencer);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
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
