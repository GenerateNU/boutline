"use client";

import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { FencerBoutDialog } from "@/features/competitor/components/fencer-bout-dialog";
import { FencerCard } from "@/features/competitor/components/fencer-card";
import { FencerEventsDialog } from "@/features/competitor/components/fencer-events-dialog";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { listCompetitors, CompetitorQuery } from "@/features/competitor/services/list-competitors";
import { PinnedFirstList } from "@/features/pinning/components/pinned-first-list";
import { useFencerDialog } from "@/features/competitor/hooks/use-fencer-dialog";
import { useInfiniteList } from "@/hooks/use-infinite-list";
import { Competitor } from "@/features/competitor/types/competitor";

interface FencerListProps {
  competitors: Competitor[];
  source: CompetitorQuery;
  total: number;
  pageSize: number;
  // On an event's tab, a row opens the fencer's next bout instead of their events.
  eventName?: string;
}

// The spectator's fencer list; a row opens that fencer's events.
function FencerList({ competitors, source, total, pageSize, eventName }: FencerListProps) {
  const { selected, open, setOpen, openings, select } = useFencerDialog();
  const { items, ...end } = useInfiniteList(competitors, total, async (offset) => {
    const { data } = await listCompetitors(source, pageSize, offset);
    return data;
  });

  return (
    <div className="flex flex-col gap-3">
      <PinnedFirstList
        aria-label="Fencers"
        className="@container flex flex-col gap-3"
        entries={items.map((competitor) => ({
          key: competitor.id,
          label: competitorName(competitor),
          pin: { kind: "fencer", item: competitor.id },
          node: <FencerCard competitor={competitor} onSelect={() => select(competitor)} />,
        }))}
      />
      <InfiniteListEnd {...end} endLabel={`All ${items.length} fencers shown`} />
      {selected &&
        (source.eventId ? (
          <FencerBoutDialog
            key={openings}
            eventPath={`/tournaments/${source.tournamentId}/events/${source.eventId}`}
            eventName={eventName ?? ""}
            fencer={selected}
            open={open}
            onOpenChange={setOpen}
          />
        ) : (
          <FencerEventsDialog
            key={openings}
            fencer={selected}
            open={open}
            onOpenChange={setOpen}
          />
        ))}
    </div>
  );
}

export { FencerList };
