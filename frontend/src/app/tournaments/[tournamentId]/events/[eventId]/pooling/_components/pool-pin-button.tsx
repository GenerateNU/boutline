"use client";

import PushPin from "@mui/icons-material/PushPin";
import PushPinOutlined from "@mui/icons-material/PushPinOutlined";
import { cn } from "cn";

import { IconSwap } from "@/components/primitives/icon-swap";
import { PinButton } from "@/components/primitives/pin-button";
import { usePinnedItems } from "@/features/pinning/hooks/use-pinned-items";
import type { PinnedEvent } from "@/features/pinning/types/pinning";

import { poolTitle } from "../_services/pool-title";
import type { PoolBoard } from "@/features/pool/types/pool-board";

interface PoolPinButtonProps {
  pool: PoolBoard;
  event: PinnedEvent;
  labelled?: boolean;
  className?: string;
}

export function PoolPinButton({ pool, event, labelled, className }: PoolPinButtonProps) {
  const { isPinned, togglePin } = usePinnedItems();
  const item = { ...event, id: pool.id };
  const pinned = isPinned("pool", item);

  const label = `${pinned ? "Unpin" : "Pin"} ${poolTitle(pool)}`;

  if (labelled) {
    return (
      <PinButton
        variant="outline"
        size="xs"
        active={pinned}
        aria-label={label}
        onClick={() => togglePin("pool", item)}
        className={cn("w-auto gap-1.5 px-3 text-xs shadow-none", className)}
      >
        <IconSwap active={pinned} icon={<PushPinOutlined aria-hidden />} activeIcon={<PushPin aria-hidden />} />
        {pinned ? "Unpin pool" : "Pin pool"}
      </PinButton>
    );
  }

  return (
    <PinButton
      variant="plain"
      size="xs"
      active={pinned}
      aria-label={label}
      onClick={() => togglePin("pool", item)}
      className={cn("[&_svg]:size-5", className)}
    />
  );
}
