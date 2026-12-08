"use client";

import { useId } from "react";

import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { DateField } from "@/components/primitives/date-field";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { TimeField } from "@/components/primitives/time-field";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { demoEventFields } from "@/features/demo/lib/demo-tournament-draft";
import { GENDER_OPTIONS, WEAPON_OPTIONS } from "@/features/event/lib/event-filters";
import { formatDateParam, parseDateParam } from "@/features/tournament/lib/date-param";

import { EventDraft } from "../_types/tournament-draft";
import {
  EVENT_FIELD_LABELS,
  EVENT_FORMATS,
  EVENT_TYPES,
  missingEventFields,
  RequiredEventField,
} from "../tournament-draft-helpers";
import { AGE_CATEGORIES, QUALIFIER_OPTIONS, RATING_LEVELS } from "../tournament-request-helpers";

interface EventFieldsProps {
  event: EventDraft;
  // True once Continue has failed, so empty fields stay marked from then on.
  attempted: boolean;
  // Names already used in the tournament, so Autofill picks a different demo event.
  takenNames: string[];
  onChange: (patch: Partial<EventDraft>) => void;
}

function EventFields({ event, attempted, takenNames, onChange }: EventFieldsProps) {
  const errorId = useId();
  // Recomputed from the event, so a field turns back to normal once it's filled.
  const invalid = new Set<RequiredEventField>(attempted ? missingEventFields(event) : []);

  // Marks an empty field and points it at the error, so a screen reader reads why.
  function invalidProps(field: RequiredEventField) {
    return invalid.has(field) ? { "aria-invalid": true, "aria-describedby": errorId } : {};
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-2 lg:gap-x-6">
      <AutofillButton className="lg:col-span-2 justify-self-end" onAutofill={() => onChange(demoEventFields(takenNames))} />
      <TextField
        label={EVENT_FIELD_LABELS.name}
        placeholder="Y14 Women's Foil"
        value={event.name}
        {...invalidProps("name")}
        onChange={(change) => onChange({ name: change.target.value })}
        required
      />
      <SelectField
        label={EVENT_FIELD_LABELS.type}
        options={EVENT_TYPES}
        value={event.type}
        {...invalidProps("type")}
        onValueChange={(type) => onChange({ type })}
        required
      />
      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        <DateField
          label={EVENT_FIELD_LABELS.date}
          value={parseDateParam(event.date)}
          {...invalidProps("date")}
          onValueChange={(date) => onChange({ date: formatDateParam(date) })}
          required
        />
        <TimeField
          label={EVENT_FIELD_LABELS.time}
          value={event.time}
          {...invalidProps("time")}
          onValueChange={(time) => onChange({ time })}
          required
        />
      </div>
      <ChipGroup
        label={EVENT_FIELD_LABELS.weapon}
        value={event.weapon}
        {...invalidProps("weapon")}
        onValueChange={(weapon) => weapon && onChange({ weapon })}
      >
        <ChipGroupOptions options={WEAPON_OPTIONS} />
      </ChipGroup>
      <ChipGroup
        label={EVENT_FIELD_LABELS.genderMix}
        value={event.genderMix}
        {...invalidProps("genderMix")}
        onValueChange={(genderMix) => genderMix && onChange({ genderMix })}
      >
        <ChipGroupOptions options={GENDER_OPTIONS} />
      </ChipGroup>
      <SelectField
        label={EVENT_FIELD_LABELS.ageCategory}
        options={AGE_CATEGORIES}
        value={event.ageCategory}
        {...invalidProps("ageCategory")}
        onValueChange={(ageCategory) => onChange({ ageCategory })}
        required
      />
      <SelectField
        label={EVENT_FIELD_LABELS.format}
        options={EVENT_FORMATS}
        value={event.format}
        {...invalidProps("format")}
        onValueChange={(format) => onChange({ format })}
        required
      />
      <SelectField
        label={EVENT_FIELD_LABELS.ratingLevel}
        options={RATING_LEVELS}
        value={event.ratingLevel}
        {...invalidProps("ratingLevel")}
        onValueChange={(ratingLevel) => onChange({ ratingLevel })}
        required
      />
      <SelectField
        label={EVENT_FIELD_LABELS.qualifier}
        options={QUALIFIER_OPTIONS}
        value={event.qualifier}
        {...invalidProps("qualifier")}
        onValueChange={(qualifier) => onChange({ qualifier })}
        required
      />

      {invalid.size > 0 ? (
        <p id={errorId} role="alert" className="text-xs text-red-dark lg:col-span-2">
          Fill in the highlighted fields to add this event.
        </p>
      ) : null}
    </div>
  );
}

export { EventFields };
