"use client";

import { cn } from "cn";

import { PinButton } from "@/components/primitives/pin-button";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import type { PinnedEvent } from "@/types/pinning";

import { poolTitle } from "@/lib/pool/pool-title";
import type { PoolBoard } from "@/types/pool-board";

interface PoolPinButtonProps {
  pool: PoolBoard;
  event: PinnedEvent;
  // Overrides the pin toggle.
  onClick?: () => void;
  className?: string;
}

export function PoolPinButton({ pool, event, onClick, className }: PoolPinButtonProps) {
  const { isPinned, togglePin } = usePinnedItems();
  const item = { ...event, id: pool.id };
  const pinned = isPinned("pool", item);

  return (
    <PinButton
      variant="plain"
      size="xs"
      active={pinned}
      aria-label={`${pinned ? "Unpin" : "Pin"} ${poolTitle(pool)}`}
      onClick={onClick ?? (() => togglePin("pool", item))}
      className={cn("[&_svg]:size-5", className)}
    />
  );
}
