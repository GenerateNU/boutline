import { useEffect, useState } from "react";

import { competitorName } from "@/features/competitor/lib/competitor-name";
import { listEventCompetitors } from "@/features/competitor/services/list-event-competitors";
import type { Competitor } from "@/features/competitor/types/competitor";
import { errorMessage } from "@/lib/error-message";

import type { PickedFencer } from "@/features/pool/types/picked-fencer";

interface PoolFencerPickerOptions {
  onOpenChange: (open: boolean) => void;
  tournamentId: string;
  eventId: string;
  excludedIds: string[];
  selected: PickedFencer[];
  onConfirm: (picked: PickedFencer[]) => void;
}

export function usePoolFencerPicker({
  onOpenChange,
  tournamentId,
  eventId,
  excludedIds,
  selected,
  onConfirm,
}: PoolFencerPickerOptions) {
  // null while loading.
  const [competitors, setCompetitors] = useState<Competitor[] | null>(null);
  const [checked, setChecked] = useState(() => new Map(selected.map(({ id, name }) => [id, name])));
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const found = await listEventCompetitors(tournamentId, eventId);
        if (!ignore) {
          setCompetitors(found);
        }
      } catch (err) {
        if (!ignore) {
          setCompetitors([]);
          setError(errorMessage(err));
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [tournamentId, eventId]);

  const term = search.trim().toLowerCase();
  const rows = (competitors ?? []).filter(
    (competitor) =>
      competitor.checkedInAt !== null &&
      !excludedIds.includes(competitor.id) &&
      competitorName(competitor).toLowerCase().includes(term),
  );

  function toggle(competitor: Competitor, on: boolean) {
    const next = new Map(checked);
    if (on) {
      next.set(competitor.id, competitorName(competitor));
    } else {
      next.delete(competitor.id);
    }
    setChecked(next);
  }

  function handleConfirm() {
    onConfirm([...checked].map(([id, name]) => ({ id, name })));
    onOpenChange(false);
  }

  return { competitors, checked, search, setSearch, error, rows, toggle, handleConfirm };
}
