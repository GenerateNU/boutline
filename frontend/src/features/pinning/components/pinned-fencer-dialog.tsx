"use client";

import ArrowForwardOutlined from "@mui/icons-material/ArrowForwardOutlined";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";

import { PoolStatusBadge } from "@/features/pool/components/pool-status-badge";
import { boutsTable } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/pool-table-data";
import { poolTitle } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_services/pool-title";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { Button } from "@/components/primitives/button";
import { ErrorState } from "@/components/primitives/error-state";
import { Loading } from "@/components/primitives/loading";
import { Text } from "@/components/primitives/text";
import { fetchFencerBouts } from "@/features/pinning/services/fencer-bouts-query";
import { fetchPinnedPools } from "@/features/pinning/services/pinned-pools-query";
import type { FencerBout } from "@/features/pinning/types/fencer-bout";
import { PoolTable } from "@/features/pool/components/pool-table";
import type { Competitor } from "@/types/competitor";
import { errorMessage } from "@/utils/error-message";

interface FencerDetails {
  bouts: FencerBout[];
  pools: PoolBoard[];
}

interface FencerDetailsState {
  details: FencerDetails | null;
  error: string | null;
  retry: () => void;
  // Old error stays up meanwhile
  retrying: boolean;
}

interface SettledDetails {
  details: FencerDetails | null;
  error: string | null;
  attempt: number;
}

function resultLabel({ status, score }: FencerBout) {
  if (status === "upcoming" || !score) {
    return "Upcoming";
  }
  const result = `${score[0]}–${score[1]}`;
  return status === "active" ? `${result} · In Progress` : result;
}

// A fencer's bouts and the pools behind them, loaded only when their dialog opens
// so the pinned page itself makes no per-fencer requests.
function useFencerDetails(fencerId: string): FencerDetailsState {
  const [settled, setSettled] = useState<SettledDetails | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const bouts = await fetchFencerBouts(fencerId);
        const poolIds = [...new Set(bouts.flatMap(({ poolId }) => (poolId ? [poolId] : [])))];
        const pools = await fetchPinnedPools(poolIds);
        if (!ignore) {
          setSettled({ details: { bouts, pools }, error: null, attempt });
        }
      } catch (caught) {
        if (!ignore) {
          setSettled({ details: null, error: errorMessage(caught), attempt });
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [fencerId, attempt]);

  const retry = () => setAttempt((current) => current + 1);

  return {
    details: settled?.details ?? null,
    error: settled?.error ?? null,
    retry,
    retrying: settled !== null && settled.error !== null && settled.attempt !== attempt,
  };
}

interface PinnedFencerDialogProps {
  fencer: Competitor;
}

// Rendered inside a Dialog.Root, like the Results tab's fencer dialog.
function PinnedFencerDialog({ fencer }: PinnedFencerDialogProps) {
  const { id, eventId, tournamentId, firstName, lastName, rating, ratingYear, team } = fencer;
  const { details, error, retry, retrying } = useFencerDetails(id);

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/20 motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out" />
      <Dialog.Content
        aria-describedby={undefined}
        className="fixed inset-x-4 top-1/2 z-50 mx-auto flex max-h-[90dvh] max-w-88 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-foreground bg-background p-4 motion-safe:data-[state=open]:animate-pop-in motion-safe:data-[state=closed]:animate-pop-out"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Dialog.Title className="truncate text-lg font-medium uppercase">
              {firstName} {lastName}
            </Dialog.Title>
            <Text variant="caption" className="uppercase">
              {team || "No club"} &middot; {rating}
              {ratingYear}
            </Text>
          </div>
          <Dialog.Close asChild>
            <Button variant="text" size="icon" aria-label="Close" className="-m-2">
              <CloseOutlined aria-hidden className="size-4" />
            </Button>
          </Dialog.Close>
        </div>

        {error && <ErrorState message={error} retry={retry} pending={retrying} />}
        {!details && !error && <Loading className="py-4" />}
        {details?.pools.map((pool) => (
          <section key={pool.id} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <h3 className="flex-1 text-sm font-medium">{poolTitle(pool)}</h3>
              <PoolStatusBadge status={pool.status} />
            </div>
            <PoolTable caption={`${poolTitle(pool)} bouts`} data={boutsTable(pool)} />
          </section>
        ))}

        {details && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Bouts</h3>
            {details.bouts.length === 0 ? (
              <Text variant="caption">No bouts yet</Text>
            ) : (
              <ul aria-label="Bouts" className="flex flex-col gap-1">
                {details.bouts.map((bout) => (
                  <li key={bout.id} className="flex items-center justify-between gap-4">
                    <Text variant="caption">
                      {bout.stage} &middot; vs {bout.opponent}
                    </Text>
                    <Text variant="caption">{resultLabel(bout)}</Text>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tournamentId && (
          <Button asChild variant="outline" className="w-full">
            <Link
              href={`/tournaments/${encodeURIComponent(tournamentId)}/events/${encodeURIComponent(eventId)}/fencers/${encodeURIComponent(id)}`}
            >
              Open fencer details
              <ArrowForwardOutlined aria-hidden />
            </Link>
          </Button>
        )}
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export { PinnedFencerDialog };
