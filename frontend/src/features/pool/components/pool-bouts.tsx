"use client";

import { useState } from "react";
import { cn } from "cn";

import { LiveScoreHistory } from "@/features/scoring/components/live-score-history";
import { PoolTable } from "@/features/pool/components/pool-table";

import { PoolStandingsTable } from "@/features/pool/components/pool-standings-table";
import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";
import { boutsTable } from "@/features/pool/lib/pool-table-data";
import { poolTitle } from "@/features/pool/lib/pool-title";
import type { PoolBoard } from "@/features/pool/types/pool-board";

import { BoutCard } from "@/features/bout/components/bout-card";
import { BoutEmptyPanel } from "@/features/bout/components/bout-empty-panel";
import { BoutTapHint } from "@/features/bout/components/bout-tap-hint";

interface PoolBoutsProps {
  pool: PoolBoard;
  // Opens selected, e.g. from the fencer dialog's link.
  initialBoutId?: string;
}


export function PoolBouts({ pool, initialBoutId }: PoolBoutsProps) {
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
        "grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none lg:grid-cols-[minmax(0,24rem)_minmax(0,1.2fr)_minmax(0,1fr)] lg:grid-rows-none lg:items-start",
        open ? "grid-rows-[auto_1fr_auto]" : "grid-rows-[auto_0fr_auto]",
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
      {/* On laptops the column stays; the faded-out card or panel overlays the shown one. */}
      <div
        aria-live="polite"
        className="overflow-hidden lg:relative lg:ml-6 lg:self-stretch lg:overflow-visible"
      >
        {detail && (
          <div
            inert={!open}
            aria-hidden={!open || undefined}
            className={cn(
              "flex flex-col gap-3 pt-3 transition-opacity ease-in-out lg:pt-0",
              open ? "opacity-100 delay-150 duration-200" : "opacity-0 duration-150 lg:absolute lg:inset-x-0 lg:top-0",
            )}
          >
            <BoutCard
              detail={detail}
              onShowAll={() => selectBout(null)}
            />
            {/* Polls only while shown; kept out of the column's announcements */}
            {open && (
              <div aria-live="off">
                <LiveScoreHistory
                  boutId={detail.id}
                  status={detail.status}
                  nameOf={(competitorId) => detail.sides.find((side) => side.competitorId === competitorId)?.name ?? ""}
                />
              </div>
            )}
          </div>
        )}
        <BoutEmptyPanel visible={!open} />
      </div>
      <div className="pt-6 lg:pt-0 lg:pl-6">
        <PoolStandingsTable pool={pool} />
      </div>
    </div>
  );
}
