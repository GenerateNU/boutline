import { useState } from "react";

import { Competitor } from "@/features/competitor/types/competitor";

export function useFencerDialog() {
  const [selected, setSelected] = useState<Competitor | null>(null);
  // Separate from `selected` so the dialog keeps its content while closing.
  const [open, setOpen] = useState(false);
  // A new key per opening remounts the dialog, so each opening fetches fresh data.
  const [openings, setOpenings] = useState(0);

  function select(competitor: Competitor) {
    setSelected(competitor);
    setOpen(true);
    setOpenings((count) => count + 1);
  }

  return { selected, open, setOpen, openings, select };
}
