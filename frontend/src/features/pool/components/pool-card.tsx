"use client";

import { cn } from "cn";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { SegmentedButton, SegmentedButtonItem } from "@/components/primitives/segmented-button";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import type { PinnedEvent } from "@/features/pinning/types/pinning";
import { PoolTable } from "@/features/pool/components/pool-table";

import { boutsTable } from "@/features/pool/lib/pool-table-data";
import { poolTitle } from "@/features/pool/lib/pool-title";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import type { PoolView } from "@/features/pool/types/pool-view";

import { PoolPinButton } from "@/features/pinning/components/pool-pin-button";
import { PoolStandingsTable } from "./pool-standings-table";
import { PoolStatusBadge } from "@/features/pool/components/pool-status-badge";

interface PoolCardProps {
  pool: PoolBoard;
  poolingPath: string;
  event: PinnedEvent;
  // Overrides the pin toggle.
  onTogglePin?: () => void;
  className?: string;
}

export const VIEW_ITEM_CLASS =
  "h-9 border-blue bg-card py-0 text-blue data-[state=on]:bg-blue data-[state=on]:text-white";

export function PoolCard({ pool, poolingPath, event, onTogglePin, className }: PoolCardProps) {
  const { isPinned } = usePinnedItems();
  const [view, setView] = useState<PoolView>("bouts");
  const title = poolTitle(pool);
  const pinned = isPinned("pool", { ...event, id: pool.id });

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-[12px] border p-4 shadow-sm transition-colors duration-250 ease-in-out",
        pinned ? "border-blue-light bg-blue-lightest" : "border-outline bg-card",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-base font-medium">{title}</h3>
        <PoolStatusBadge status={pool.status} />
        <PoolPinButton
          pool={pool}
          event={event}
          onClick={onTogglePin}
          className="-my-1 -mr-2"
        />
      </div>
      <SegmentedButton
        type="single"
        value={view}
        // Radix reports "" when the active item is clicked again; keep the current view.
        onValueChange={(value) => value && setView(value as PoolView)}
        aria-label={`${title} view`}
        className="flex w-full rounded-md border-blue"
      >
        <SegmentedButtonItem value="bouts" className={VIEW_ITEM_CLASS}>
          Bouts
        </SegmentedButtonItem>
        <SegmentedButtonItem value="standings" className={VIEW_ITEM_CLASS}>
          Standings
        </SegmentedButtonItem>
      </SegmentedButton>
      {view === "bouts" ? (
        <PoolTable caption={`${title} bouts`} data={boutsTable(pool)} />
      ) : (
        <PoolStandingsTable pool={pool} />
      )}
      {/* Level across a stretched row. */}
      <Button asChild variant="outline" className="mt-auto w-full">
        <Link href={`${poolingPath}/${pool.id}`}>View pool</Link>
      </Button>
    </article>
  );
}
