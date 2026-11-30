"use client";

import { useState } from "react";

import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import {
  AGE_OPTIONS,
  GENDER_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  WEAPON_OPTIONS,
} from "@/features/event/lib/event-filters";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";

const FILTER_PARAMS = ["weapon", "age", "gender", "status", "type"];
const NO_VALUES = Object.fromEntries(FILTER_PARAMS.map((param) => [param, ""]));

function EventFilterSheet() {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(NO_VALUES);

  function load() {
    setValues(Object.fromEntries(FILTER_PARAMS.map((param) => [param, searchParams.get(param) ?? ""])));
  }

  function groupProps(param: string) {
    return {
      value: values[param],
      onValueChange: (value: string) => setValues({ ...values, [param]: value }),
    };
  }

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          load();
        }
        setOpen(next);
      }}
      triggerLabel="Filter events"
      description="Narrow the event list"
      submitLabel="Show Events"
      onReset={() => setValues(NO_VALUES)}
      onSubmit={() => {
        setFilters(values);
        setOpen(false);
      }}
    >
      <ChipGroup label="Weapon" {...groupProps("weapon")}>
        <ChipGroupOptions options={WEAPON_OPTIONS} />
      </ChipGroup>

      <SelectField
        label="Age Category"
        placeholder="Any age category"
        options={AGE_OPTIONS}
        {...groupProps("age")}
      />

      <ChipGroup label="Gender" {...groupProps("gender")}>
        <ChipGroupOptions options={GENDER_OPTIONS} />
      </ChipGroup>
      <ChipGroup label="Event Status" {...groupProps("status")}>
        <ChipGroupOptions options={STATUS_OPTIONS} />
      </ChipGroup>

      <ChipGroup label="Event Type" {...groupProps("type")}>
        <ChipGroupOptions options={TYPE_OPTIONS} />
      </ChipGroup>
    </FilterSheetDialog>
  );
}

export { EventFilterSheet };
