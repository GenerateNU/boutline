"use client";

import { useState } from "react";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { findStates, stateName } from "@/features/location/lib/us-states";
import { LocationRadiusField } from "@/features/tournament/components/location-radius-field";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { useLocationAnchor } from "@/features/tournament/hooks/use-location-anchor";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { DEFAULT_RADIUS_MI } from "@/features/tournament/lib/tournament-filters";
import type { TournamentStatus } from "@/features/tournament/types/tournament";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";
import { apiRequest } from "@/services/api-request";
import type { TeamListResult } from "@/types/competitor";

const STATUS_ORDER: TournamentStatus[] = ["ended", "active", "pending"];
const CLUB_RESULT_LIMIT = 10;

function FilterSheet() {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const anchor = useLocationAnchor();

  const clubField = useFilterSearch(async (term) => {
    const query = new URLSearchParams({ limit: String(CLUB_RESULT_LIMIT), q: term });
    const result = await apiRequest<TeamListResult>(`/clubs?${query}`);
    return result.data.map(({ name }) => ({ value: name, label: name }));
  });

  const stateField = useFilterSearch(async (term) =>
    findStates(term).map(({ code, name }) => ({ value: code, label: name })),
  );

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setStatus(searchParams.get("status") ?? "");
          clubField.reset(searchParams.get("club") ?? "");
          stateField.reset(searchParams.get("state") ?? "");
          anchor.adopt(searchParams);
        }
        setOpen(next);
      }}
      triggerLabel="Filter tournaments"
      description="Narrow the tournament list"
      submitLabel="Show Tournaments"
      onReset={() => {
        setStatus("");
        clubField.reset();
        stateField.reset();
        anchor.clearAnchor();
        anchor.setRadius(DEFAULT_RADIUS_MI);
      }}
      onSubmit={() => {
        setFilters({
          status,
          club: clubField.submitValue(),
          state: stateField.submitValue(),
          near: anchor.anchor?.point,
          // The radius means nothing without a point to measure from.
          radius_mi: anchor.anchor ? String(anchor.radius) : undefined,
          near_label: anchor.searchedLabel || undefined,
          // Cleared explicitly: setFilters merges onto the current query, so a
          // bookmarked link from the gazetteer, or the retired country filter,
          // would otherwise keep it forever.
          place: undefined,
          country: undefined,
        });
        setOpen(false);
      }}
    >
      {/* Picking a suggestion empties its search box, so the picks show here until submitted. */}
      {(clubField.value || stateField.value || anchor.anchor) && (
        <div className="flex flex-wrap gap-2">
          {anchor.anchor && (
            <Chip
              onDismiss={anchor.clearAnchor}
              dismissLabel={`Remove ${anchor.anchor.label}`}
            >
              {anchor.anchor.label}
            </Chip>
          )}
          {stateField.value && (
            <Chip
              onDismiss={() => stateField.reset()}
              dismissLabel={`Remove ${stateName(stateField.value)}`}
            >
              {stateName(stateField.value)}
            </Chip>
          )}
          {clubField.value && (
            <Chip onDismiss={() => clubField.reset()} dismissLabel={`Remove ${clubField.value}`}>
              {clubField.value}
            </Chip>
          )}
        </div>
      )}

      <LocationRadiusField
        location={anchor.location}
        searchedLabel={anchor.searchedLabel}
        anchor={anchor.anchor}
        message={anchor.message}
        radius={anchor.radius}
        onRadiusChange={anchor.setRadius}
        geoStatus={anchor.geoStatus}
        onPick={anchor.pickLocation}
        onRequestMyLocation={anchor.requestMyLocation}
      />

      <FilterSearchField
        label="State"
        value={stateField.query}
        onChange={(event) => stateField.change(event.target.value)}
        suggestions={stateField.suggestions}
        failed={stateField.failed}
        loading={stateField.loading}
        selected={stateField.value}
        onPick={stateField.pick}
        maxLength={20}
        noun="states"
      />

      <FilterSearchField
        label="Club"
        value={clubField.query}
        onChange={(event) => clubField.change(event.target.value)}
        suggestions={clubField.suggestions}
        failed={clubField.failed}
        loading={clubField.loading}
        selected={clubField.value}
        onPick={clubField.pick}
        onCommitText={clubField.commitText}
        maxLength={120}
        noun="clubs"
      />

      <ChipGroup label="Tournament Status" value={status} onValueChange={setStatus}>
        {STATUS_ORDER.map((value) => (
          <ChipGroupItem key={value} value={value} className="flex-1">
            {statusLabels[value]}
          </ChipGroupItem>
        ))}
      </ChipGroup>
    </FilterSheetDialog>
  );
}

export { FilterSheet };
