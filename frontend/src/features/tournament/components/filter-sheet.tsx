"use client";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { stateName } from "@/features/location/lib/us-states";
import { LocationRadiusField } from "@/features/tournament/components/location-radius-field";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { useTournamentFilterSheet } from "@/features/tournament/hooks/use-tournament-filter-sheet";
import { STATUS_ORDER } from "@/features/tournament/constants";

function FilterSheet() {
  const { open, onOpenChange, status, setStatus, anchor, clubField, stateField, reset, submit } =
    useTournamentFilterSheet();

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={onOpenChange}
      triggerLabel="Filter tournaments"
      description="Narrow the tournament list"
      submitLabel="Show Tournaments"
      onReset={reset}
      onSubmit={submit}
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
