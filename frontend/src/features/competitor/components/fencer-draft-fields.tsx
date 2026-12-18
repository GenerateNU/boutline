import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { BirthdateField } from "@/features/competitor/components/birthdate-field";
import {
  missingFencerFields,
  type EventOption,
  type FencerDraft,
  type RequiredFencerField,
} from "@/features/competitor/lib/fencer-draft";
import { DIVISION_CHOICES, GENDER_OPTIONS, NO_RATING, RATING_CHOICES } from "@/features/competitor/lib/fencer-filters";
import type { CompetitorRating } from "@/features/competitor/types/competitor-import";

const RATINGS = RATING_CHOICES.filter(({ value }) => value !== NO_RATING);

interface FencerDraftFieldsProps {
  fencer: FencerDraft;
  // Given only when the fencer's event isn't fixed.
  events?: EventOption[];
  disabled: boolean;
  // The card's problems line, which invalid fields point at.
  problemsId: string;
  onChange: (patch: Partial<FencerDraft>) => void;
}

function FencerDraftFields({ fencer, events, disabled, problemsId, onChange }: FencerDraftFieldsProps) {
  const missing = missingFencerFields(fencer);
  const divisions = !fencer.division || DIVISION_CHOICES.includes(fencer.division)
    ? DIVISION_CHOICES
    : [fencer.division, ...DIVISION_CHOICES];

  function invalidProps(invalid: boolean) {
    return invalid ? { "aria-invalid": true, "aria-describedby": problemsId } : {};
  }

  function missingProps(field: RequiredFencerField) {
    return invalidProps(missing.includes(field));
  }

  function handleRatingYear(value: string) {
    const year = Number(value);
    onChange({ ratingYear: value === "" || Number.isNaN(year) ? undefined : year });
  }

  return (
    <fieldset disabled={disabled} className="grid grid-cols-2 gap-x-3 gap-y-4">
      <TextField
        label="First name"
        value={fencer.firstName}
        {...missingProps("firstName")}
        onChange={(change) => onChange({ firstName: change.target.value })}
        required
      />
      <TextField
        label="Last name"
        value={fencer.lastName}
        {...missingProps("lastName")}
        onChange={(change) => onChange({ lastName: change.target.value })}
        required
      />
      <TextField
        label="Club"
        className="col-span-2"
        value={fencer.club}
        onChange={(change) => onChange({ club: change.target.value })}
      />
      <SelectField
        label="Rating"
        options={RATINGS}
        value={fencer.rating}
        onValueChange={(rating) => onChange({ rating: rating as CompetitorRating })}
      />
      <TextField
        label="Rating year"
        inputMode="numeric"
        maxLength={4}
        value={fencer.ratingYear?.toString() ?? ""}
        onChange={(change) => handleRatingYear(change.target.value)}
      />
      <SelectField
        label="Gender"
        options={GENDER_OPTIONS}
        value={fencer.gender}
        {...missingProps("gender")}
        onValueChange={(gender) => onChange({ gender })}
        required
      />
      <BirthdateField
        value={fencer.birthdate}
        onValueChange={(birthdate) => onChange({ birthdate })}
        required
        {...missingProps("birthdate")}
      />
      <SelectField
        label="Division"
        className="col-span-2"
        options={divisions}
        value={fencer.division}
        {...missingProps("division")}
        onValueChange={(division) => onChange({ division })}
        required
      />
      <TextField
        label="Member #"
        className="col-span-2"
        inputMode="numeric"
        value={fencer.memberNumber}
        onChange={(change) => onChange({ memberNumber: change.target.value })}
      />
      {events ? (
        <SelectField
          label="Event"
          className="col-span-2"
          options={events.map(({ id, name }) => ({ value: id, label: name }))}
          value={fencer.eventId}
          {...invalidProps(fencer.eventId === "")}
          onValueChange={(eventId) => onChange({ eventId })}
          required
        />
      ) : null}
    </fieldset>
  );
}

export { FencerDraftFields };
