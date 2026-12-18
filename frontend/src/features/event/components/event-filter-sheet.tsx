"use client";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { DateField } from "@/components/primitives/date-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import { useEventFilterDraft } from "@/features/event/hooks/use-event-filter-draft";
import {
  AGE_OPTIONS,
  GENDER_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  WEAPON_OPTIONS,
} from "@/features/event/lib/event-filters";
import { parseDateParam } from "@/features/tournament/lib/date-param";

interface EventFilterSheetProps {
  // "YYYY-MM-DD" days with events. Passing them adds a Date picker that marks them, for pages
  // without a day strip; otherwise the strip owns the date and the sheet leaves it alone.
  eventDays?: string[];
}

function EventFilterSheet({ eventDays }: EventFilterSheetProps) {
  const { open, onOpenChange, date, setDate, chips, removeChip, groupProps, reset, submit } =
    useEventFilterDraft(eventDays);

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={onOpenChange}
      triggerLabel="Filter events"
      description="Narrow the event list"
      submitLabel="Show Events"
      onReset={reset}
      onSubmit={submit}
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
