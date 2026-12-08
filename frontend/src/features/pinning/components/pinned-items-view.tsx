"use client";

import { Fragment, useMemo, useState } from "react";

import { PoolCard } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_components/pool-card";
import { poolTitle } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/pool-title";
import { BoutCard } from "@/app/tournaments/[tournamentId]/events/[eventId]/tableau/_components/bout-card";
import { boutTitle } from "@/app/tournaments/[tournamentId]/events/[eventId]/tableau/_components/tableau-utils";
import { LastUpdated } from "@/components/primitives/last-updated";
import { PinButton } from "@/components/primitives/pin-button";
import { ListCard } from "@/components/primitives/list-card";
import { TimeGroupList } from "@/components/primitives/time-group";
import { Text } from "@/components/primitives/text";
import { ClubCard } from "@/features/competitor/components/club-card";
import { FencerCard } from "@/features/competitor/components/fencer-card";
import { FencerEventsDialog } from "@/features/competitor/components/fencer-events-dialog";
import { ConfirmUnpinModal, PendingUnpin } from "@/features/pinning/components/confirm-unpin-modal";
import { PinnedItemsSkeleton } from "@/features/pinning/components/pinned-items-skeleton";
import { PinnedBoutEntry, usePinnedBouts } from "@/features/pinning/hooks/use-pinned-bouts";
import { usePinnedFencers } from "@/features/pinning/hooks/use-pinned-fencers";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import { type PinnedPoolEntry, usePinnedPools } from "@/features/pinning/hooks/use-pinned-pools";
import { PinnedSectionKind, PinnedTab, pinnedSections } from "@/features/pinning/services/pinned-tab";
import type { PinnedItems } from "@/features/pinning/types/pinning";
import type { Competitor } from "@/types/competitor";

const compare = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });

// Pins from every tournament share one store, so the page keeps only this tournament's.
function pinnedInTournament(
  { bouts, clubs, pools, tableaus }: PinnedItems,
  eventNames: Record<string, string>,
  tournamentId?: string,
) {
  const inScope = <T extends { tournamentId: string }>(items: T[]) =>
    tournamentId ? items.filter((item) => item.tournamentId === tournamentId) : [...items];

  return {
    clubs: inScope(clubs).sort((a, b) => compare(a.name, b.name)),
    pools: inScope(pools),
    tableaus: inScope(tableaus).sort((a, b) =>
      compare(eventNames[a.eventId] ?? "", eventNames[b.eventId] ?? ""),
    ),
    bouts: inScope(bouts),
  };
}

// Pools sort by event, then by number from the live pool ("Pool 2" before "Pool 10").
function sortPools(pools: PinnedPoolEntry[], eventNames: Record<string, string>) {
  return [...pools].sort(
    (a, b) =>
      compare(eventNames[a.pin.eventId] ?? "", eventNames[b.pin.eventId] ?? "") || a.pool.number - b.pool.number,
  );
}

// Bouts sort by event, then from the first round to the final, then by bout number.
function sortBouts(bouts: PinnedBoutEntry[], eventNames: Record<string, string>) {
  return [...bouts].sort(
    (a, b) =>
      compare(eventNames[a.pin.eventId] ?? "", eventNames[b.pin.eventId] ?? "") ||
      b.round.size - a.round.size ||
      a.bout.number - b.bout.number,
  );
}

interface PinnedSectionProps {
  title: string;
  empty: string;
  isEmpty: boolean;
  // A section whose request failed shows why, while the other sections stay usable.
  error?: string | null;
  live?: { updatedAt: number | null; failing: boolean };
  listClassName?: string;
  children: React.ReactNode;
}

function PinnedSection({ title, empty, isEmpty, error, live, listClassName, children }: PinnedSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <Text as="h2" variant="title">
        {title}
      </Text>
      {live && !error && <LastUpdated updatedAt={live.updatedAt} failing={live.failing} />}
      {error ? (
        <p role="alert" className="text-sm text-red-dark">
          {error}
        </p>
      ) : isEmpty ? (
        <Text variant="muted">{empty}</Text>
      ) : (
        <TimeGroupList className={listClassName}>{children}</TimeGroupList>
      )}
    </section>
  );
}

interface PinnedBoutItemProps {
  entry: PinnedBoutEntry;
  eventName?: string;
  onUnpin: (name: string) => void;
}

function PinnedBoutItem({ entry: { bout, round }, eventName, onUnpin }: PinnedBoutItemProps) {
  const name = `${bout.top.firstName} ${bout.top.lastName} vs ${bout.bottom.firstName} ${bout.bottom.lastName}`;

  return (
    <li className="flex flex-col gap-2">
      <Text variant="caption">{eventName}</Text>
      <BoutCard
        bout={bout}
        title={boutTitle(round, bout.number)}
        roundName={round.name}
        pin={
          <PinButton
            variant="plain"
            size="xs"
            active
            aria-label={`Unpin ${name}`}
            className="[&_svg]:size-5"
            onClick={() => onUnpin(name)}
          />
        }
      />
    </li>
  );
}

interface PinnedItemsViewProps {
  tournamentId?: string;
  // Event id to name, for the tournament's events.
  eventNames: Record<string, string>;
  tab?: PinnedTab;
}

function PinnedItemsView({ tournamentId, eventNames, tab = "all" }: PinnedItemsViewProps) {
  const { pinned, togglePin } = usePinnedItems();
  const [selected, setSelected] = useState<Competitor | null>(null);
  // Separate from `selected` so the dialog keeps its content while closing.
  const [open, setOpen] = useState(false);
  // A new key per opening remounts the dialog, so each opening fetches fresh data.
  const [openings, setOpenings] = useState(0);
  // Unpins here ask first.
  const [pendingUnpin, setPendingUnpin] = useState<PendingUnpin | null>(null);
  const scoped = useMemo(
    () => pinnedInTournament(pinned, eventNames, tournamentId),
    [pinned, eventNames, tournamentId],
  );
  const { fencers, error: fencersError } = usePinnedFencers(tournamentId);
  const { pools, error: poolsError, updatedAt: poolsUpdatedAt, failing: poolsFailing } = usePinnedPools(scoped.pools);
  const { bouts, error: boutsError, updatedAt: boutsUpdatedAt, failing: boutsFailing } = usePinnedBouts(scoped.bouts);

  // Wait until each request has either loaded or failed, so no section flashes its empty message.
  const loading = (!fencers && !fencersError) || (!pools && !poolsError) || (!bouts && !boutsError);
  if (loading) {
    return <PinnedItemsSkeleton tab={tab} />;
  }

  const fencerSection = (
    <PinnedSection
      title="Fencers"
      empty="No pinned fencers yet"
      isEmpty={!fencers?.length}
      error={fencersError}
      listClassName="@container lg:flex"
    >
      {fencers?.map((fencer) => (
        <li key={fencer.id}>
          <FencerCard
            competitor={fencer}
            onSelect={() => {
              setSelected(fencer);
              setOpen(true);
              setOpenings((count) => count + 1);
            }}
            onTogglePin={() =>
              setPendingUnpin({
                name: `${fencer.firstName} ${fencer.lastName}`,
                unpin: () => togglePin("fencer", fencer.id),
              })
            }
          />
        </li>
      ))}
    </PinnedSection>
  );
  const clubSection = (
    <PinnedSection title="Clubs" empty="No pinned clubs yet" isEmpty={scoped.clubs.length === 0}>
      {scoped.clubs.map((club) => (
        <li key={`${club.tournamentId}/${club.name}`}>
          <ClubCard
            name={club.name}
            tournamentId={club.tournamentId}
            onTogglePin={() => setPendingUnpin({ name: club.name, unpin: () => togglePin("club", club) })}
          />
        </li>
      ))}
    </PinnedSection>
  );
  const poolSection = (
    <PinnedSection
      title="Pools"
      empty="No pinned pools yet"
      isEmpty={!pools?.length}
      error={poolsError}
      live={{ updatedAt: poolsUpdatedAt, failing: poolsFailing }}
      listClassName="gap-6 lg:grid-cols-3 lg:gap-6"
    >
      {sortPools(pools ?? [], eventNames).map(({ pool, pin }) => (
        <li key={pool.id} className="flex flex-col gap-2">
          <Text variant="caption">{eventNames[pin.eventId]}</Text>
          <PoolCard
            pool={pool}
            poolingPath={`/tournaments/${encodeURIComponent(pin.tournamentId)}/events/${encodeURIComponent(pin.eventId)}/pooling`}
            event={pin}
            className="flex-1"
            onTogglePin={() =>
              setPendingUnpin({ name: poolTitle(pool), unpin: () => togglePin("pool", pin) })
            }
          />
        </li>
      ))}
    </PinnedSection>
  );
  const tableauSection = (
    <PinnedSection title="Tableaus" empty="No pinned tableaus yet" isEmpty={scoped.tableaus.length === 0}>
      {scoped.tableaus.map((tableau) => (
        <li key={tableau.eventId}>
          <ListCard
            title={eventNames[tableau.eventId] ?? "Tableau"}
            description="Tableau"
            href={`/tournaments/${encodeURIComponent(tableau.tournamentId)}/events/${encodeURIComponent(tableau.eventId)}/tableau`}
            pinned
            onTogglePin={() =>
              setPendingUnpin({
                name: `${eventNames[tableau.eventId] ?? "this"} tableau`,
                unpin: () => togglePin("tableau", tableau),
              })
            }
          />
        </li>
      ))}
    </PinnedSection>
  );

  const boutSection = (
    <PinnedSection
      title="Bouts"
      empty="No pinned bouts yet"
      isEmpty={!bouts?.length}
      error={boutsError}
      live={{ updatedAt: boutsUpdatedAt, failing: boutsFailing }}
      listClassName="gap-6 lg:grid-cols-3 lg:gap-6"
    >
      {sortBouts(bouts ?? [], eventNames).map((entry) => (
        <PinnedBoutItem
          key={entry.bout.id}
          entry={entry}
          eventName={eventNames[entry.pin.eventId]}
          onUnpin={(name) => setPendingUnpin({ name, unpin: () => togglePin("bout", entry.pin) })}
        />
      ))}
    </PinnedSection>
  );

  const sections: Record<PinnedSectionKind, React.ReactNode> = {
    fencers: fencerSection,
    clubs: clubSection,
    pools: poolSection,
    tableaus: tableauSection,
    bouts: boutSection,
  };

  return (
    <>
      <div className="flex flex-col gap-10">
        {pinnedSections(tab).map((kind) => (
          <Fragment key={kind}>{sections[kind]}</Fragment>
        ))}
      </div>
      {selected && (
        <FencerEventsDialog
          key={openings}
          fencer={selected}
          open={open}
          onOpenChange={setOpen}
        />
      )}
      <ConfirmUnpinModal pending={pendingUnpin} onClose={() => setPendingUnpin(null)} />
    </>
  );
}

export { PinnedItemsView };
