import { useState } from "react";

import type { PoolStageResultFilters } from "@/features/pool-stage/types/pool-stage-result";

export function useResultsFilterDraft(filters: PoolStageResultFilters, onApply: (filters: PoolStageResultFilters) => void) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const active = filters.status !== null || filters.poolNumber !== null;

  function onOpenChange(next: boolean) {
    // Reopening starts from the applied filters, so closing without Show results drops the draft.
    if (next) {
      setDraft(filters);
    }
    setOpen(next);
  }

  function submit() {
    onApply(draft);
    setOpen(false);
  }

  return { open, onOpenChange, draft, setDraft, active, submit };
}
