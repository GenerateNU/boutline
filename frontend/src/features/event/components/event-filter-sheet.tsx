"use client";

import { format } from "date-fns";
import { useState } from "react";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { DateField } from "@/components/primitives/date-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import {
  AGE_OPTIONS,
  eventFilterChips,
  GENDER_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  WEAPON_OPTIONS,
  type EventFilters,
} from "@/features/event/lib/event-filters";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";

const FILTER_PARAMS = ["weapon", "age", "gender", "status", "type"];
const NO_VALUES = Object.fromEntries(FILTER_PARAMS.map((param) => [param, ""]));

interface EventFilterSheetProps {
  // "YYYY-MM-DD" days with events. Passing them adds a Date picker that marks them, for pages
  // without a day strip; otherwise the strip owns the date and the sheet leaves it alone.
  eventDays?: string[];
}

function EventFilterSheet({ eventDays }: EventFilterSheetProps) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(NO_VALUES);
  const [date, setDate] = useState<Date>();

  function load() {
    setValues(Object.fromEntries(FILTER_PARAMS.map((param) => [param, searchParams.get(param) ?? ""])));
    if (eventDays) {
      setDate(parseDateParam(searchParams.get("date")));
    }
  }

  // The picks so far, as chips at the top of the sheet; removing one only clears it here until Show Events.
  const chips = [
    ...eventFilterChips(values as EventFilters),
    { param: "date", name: "Date", value: date && format(date, "MMM d") },
  ].filter((chip) => chip.value);

  function removeChip(param: string) {
    if (param === "date") {
      setDate(undefined);
    } else {
      setValues({ ...values, [param]: "" });
    }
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
      onReset={() => {
        setValues(NO_VALUES);
        setDate(undefined);
      }}
      onSubmit={() => {
        setFilters(eventDays ? { ...values, date: date && formatDateParam(date) } : values);
        setOpen(false);
      }}
    >
      {chips.length > 0 ? (
        <ul aria-label="Selected filters" className="flex flex-wrap gap-2">
          {chips.map(({ param, name, value }) => (
            <li key={param}>
              <Chip onDismiss={() => removeChip(param)} dismissLabel={`Remove ${name}: ${value}`}>
                {name}: {value}
              </Chip>
            </li>
          ))}
        </ul>
      ) : null}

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

      {eventDays ? (
        <DateField
          label="Date"
          value={date}
          onValueChange={setDate}
          eventDates={eventDays.flatMap((day) => parseDateParam(day) ?? [])}
        />
      ) : null}

      <ChipGroup label="Event Type" {...groupProps("type")}>
        <ChipGroupOptions options={TYPE_OPTIONS} />
      </ChipGroup>
    </FilterSheetDialog>
  );
}

export { EventFilterSheet };
