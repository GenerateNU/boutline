import { useState } from "react";

import type { PoolStatus } from "@/features/pool/types/pool-board";

export function useBoutStatusFilter(statuses: PoolStatus[], onApply: (statuses: PoolStatus[]) => void) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(statuses);
  const active = statuses.length > 0;

  function handleOpenChange(next: boolean) {
    // Reopening starts from the applied filter, so closing without Show bouts drops the draft.
    if (next) {
      setDraft(statuses);
    }
    setOpen(next);
  }

  function handleSubmit() {
    onApply(draft);
    setOpen(false);
  }

  return { open, draft, setDraft, active, handleOpenChange, handleReset: () => setDraft([]), handleSubmit };
}
