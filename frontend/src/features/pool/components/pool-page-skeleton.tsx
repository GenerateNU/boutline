"use client";

import { useParams } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Skeleton } from "@/components/primitives/skeleton";

import { PoolStandingsHead } from "@/features/pool/components/pool-standings-head";
import { PoolTableSkeleton } from "./pool-table-skeleton";

import { BoutTapHint } from "@/features/bout/components/bout-tap-hint";
import { STAT_COLUMNS } from "@/features/pool/constants";

const STANDINGS_ROWS = Array.from({ length: 6 }, (_, index) => index);

function StandingsRowSkeleton() {
  return (
    <tr>
      <td className="px-2 py-2">
        <Skeleton className="h-4 w-4" />
      </td>
      <td className="w-full px-2 py-2">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </td>
      {STAT_COLUMNS.map((label) => (
        <td key={label} className="px-2 py-2">
          <Skeleton className="mx-auto h-4 w-5" />
        </td>
      ))}
    </tr>
  );
}

// Drawn by loading screens, which receive no params, so the back link reads them from the URL.
export function PoolPageSkeleton() {
  const { tournamentId, eventId } = useParams<{ tournamentId: string; eventId: string }>();

  return (
    <div className="flex flex-col gap-6 font-manrope">
      <span role="status" className="sr-only">
        Loading pool
      </span>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <BackButton href={`/tournaments/${tournamentId}/events/${eventId}/pooling`}>
            <span className="sr-only">Back to </span>Pooling
          </BackButton>
          <Skeleton className="size-6 rounded-full lg:size-9" />
        </div>
        <Skeleton className="h-8 w-56 max-w-full" />
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-6 w-20 rounded-full" />
          <span aria-hidden className="size-1 rounded-full bg-neutral-muted" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[24rem_minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
        <div>
          <PoolTableSkeleton />
          <BoutTapHint loading />
        </div>
        <Skeleton className="hidden self-stretch rounded-[12px] lg:block" />
        <div className="overflow-hidden rounded-[12px] border border-outline bg-card">
          <table className="w-full border-collapse">
            <PoolStandingsHead />
            <tbody aria-hidden className="divide-y divide-outline">
              {STANDINGS_ROWS.map((index) => (
                <StandingsRowSkeleton key={index} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
