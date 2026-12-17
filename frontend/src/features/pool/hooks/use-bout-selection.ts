import { useState } from "react";

import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";
import type { PoolBoard } from "@/features/pool/types/pool-board";

// The shown bout outlives the selection so its card can fade out.
export function useBoutSelection(pool: PoolBoard, initialBoutId?: string) {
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

  return { selectedBoutId, detail, open, selectBout };
}
