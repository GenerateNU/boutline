import { useState } from "react";

import { DEFAULT_POOL_FILTERS, hasActiveFilters } from "@/features/pool/lib/pool-list-query";
import type { PoolFilters } from "@/features/pool/types/pool-filters";

export function usePoolFilterDraft(filters: PoolFilters, onApply: (filters: PoolFilters) => void) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const [fencerQuery, setFencerQuery] = useState("");
  const [clubQuery, setClubQuery] = useState("");
  const active = hasActiveFilters(filters);

  function handleOpenChange(next: boolean) {
    // Reopening starts from the applied filters, so closing without Show pools drops the draft.
    if (next) {
      setDraft(filters);
      setFencerQuery("");
      setClubQuery("");
    }
    setOpen(next);
  }

  function reset() {
    setDraft(DEFAULT_POOL_FILTERS);
    setFencerQuery("");
    setClubQuery("");
  }

  function submit() {
    onApply(draft);
    setOpen(false);
  }

  return {
    open,
    draft,
    setDraft,
    fencerQuery,
    setFencerQuery,
    clubQuery,
    setClubQuery,
    active,
    handleOpenChange,
    reset,
    submit,
  };
}
