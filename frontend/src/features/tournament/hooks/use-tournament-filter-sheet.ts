import { useState } from "react";

import { findStates } from "@/features/location/lib/us-states";
import { useLocationAnchor } from "@/features/tournament/hooks/use-location-anchor";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { DEFAULT_RADIUS_MI } from "@/features/tournament/lib/tournament-filters";
import { useFilterSearch } from "@/hooks/use-filter-search";
import { searchClubs } from "@/features/tournament/services/search-clubs";
import { CLUB_RESULT_LIMIT } from "@/features/tournament/constants";

export function useTournamentFilterSheet() {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const anchor = useLocationAnchor();

  const clubField = useFilterSearch(async (term) => {
    const result = await searchClubs(CLUB_RESULT_LIMIT, term);
    return result.data.map(({ name }) => ({ value: name, label: name }));
  });

  const stateField = useFilterSearch(async (term) =>
    findStates(term).map(({ code, name }) => ({ value: code, label: name })),
  );

  function onOpenChange(next: boolean) {
    if (next) {
      setStatus(searchParams.get("status") ?? "");
      clubField.reset(searchParams.get("club") ?? "");
      stateField.reset(searchParams.get("state") ?? "");
      anchor.adopt(searchParams);
    }
    setOpen(next);
  }

  function reset() {
    setStatus("");
    clubField.reset();
    stateField.reset();
    anchor.clearAnchor();
    anchor.setRadius(DEFAULT_RADIUS_MI);
  }

  function submit() {
    setFilters({
      status,
      club: clubField.submitValue(),
      state: stateField.value || undefined,
      near: anchor.anchor?.point,
      // The radius means nothing without a point to measure from.
      radius_mi: anchor.anchor ? String(anchor.radius) : undefined,
      near_label: anchor.searchedLabel || undefined,
    });
    setOpen(false);
  }

  return { open, onOpenChange, status, setStatus, anchor, clubField, stateField, reset, submit };
}
