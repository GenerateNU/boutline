"use client";

import { useState } from "react";
import { cn } from "cn";

import { PoolTable } from "@/features/pool/components/pool-table";

import { PoolStandingsTable } from "../../_components/pool-standings-table";
import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";
import { boutsTable } from "../../_services/pool-table-data";
import { poolTitle } from "../../_services/pool-title";
import type { PoolBoard } from "@/features/pool/types/pool-board";

import { BoutCard } from "./bout-card";
import { BoutTapHint } from "./bout-tap-hint";

interface PoolBoutsProps {
  pool: PoolBoard;
  fencersPath: string;
  boutsPath: string;
  canReferee: boolean;
  // Opens selected, e.g. from the fencer dialog's link.
  initialBoutId?: string;
}

const OPEN_TRACKS = "grid-rows-[auto_1fr_auto] lg:grid-cols-[minmax(0,24rem)_minmax(0,25.5rem)_minmax(0,25.5rem)]";
const CLOSED_TRACKS = "grid-rows-[auto_0fr_auto] lg:grid-cols-[minmax(0,24rem)_minmax(0,0rem)_minmax(0,25.5rem)]";

export function PoolBouts({ pool, fencersPath, boutsPath, canReferee, initialBoutId }: PoolBoutsProps) {
  const initial = initialBoutId && poolBoutDetail(pool, initialBoutId) ? initialBoutId : null;
  const [selectedBoutId, setSelectedBoutId] = useState<string | null>(initial);
  const [shownBoutId, setShownBoutId] = useState<string | null>(initial);
  const detail = shownBoutId ? poolBoutDetail(pool, shownBoutId) : null;
  const open = selectedBoutId !== null;

  function selectBout(boutId: string | null) {
    setSelectedBoutId(boutId);
    if (boutId) {
      setShownBoutId(boutId);
    }
  }

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,grid-template-columns] duration-300 ease-in-out motion-reduce:transition-none lg:grid-rows-none lg:items-start",
        open ? OPEN_TRACKS : CLOSED_TRACKS,
      )}
    >
      <div>
        <PoolTable
          caption={`${poolTitle(pool)} bouts`}
          data={boutsTable(pool)}
          selectedBoutId={selectedBoutId}
          onSelectBout={(boutId) => selectBout(selectedBoutId === boutId ? null : boutId)}
        />
        <BoutTapHint dismissed={open} />
      </div>
      <div aria-live="polite" className="overflow-hidden">
        {detail && (
          <div
            inert={!open}
            aria-hidden={!open || undefined}
            className={cn(
              "flex flex-col gap-3 pt-3 transition-opacity ease-in-out lg:min-w-72 lg:pt-0 lg:pl-6",
              open ? "opacity-100 delay-150 duration-200" : "opacity-0 duration-150",
            )}
          >
            <p className="text-center text-sm text-neutral-secondary">Showing the bout you tapped</p>
            <BoutCard
              detail={detail}
              fencersPath={fencersPath}
              refereePath={canReferee ? `${boutsPath}/${detail.id}/referee` : null}
              onShowAll={() => selectBout(null)}
            />
          </div>
        )}
      </div>
      <div className="pt-6 lg:pt-0 lg:pl-6">
        <PoolStandingsTable pool={pool} />
      </div>
    </div>
  );
}
