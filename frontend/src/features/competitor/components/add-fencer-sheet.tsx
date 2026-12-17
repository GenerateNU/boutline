"use client";

import { EMD_FORM_FIELDS, CSV_ACCEPT } from "@/features/competitor/constants";
import { Button } from "@/components/primitives/button";
import { ImportDropzone } from "@/components/primitives/import-dropzone";
import { SelectField } from "@/components/primitives/select-field";
import { Sheet } from "@/components/primitives/sheet";
import { TextField } from "@/components/primitives/text-field";
import { BirthdateField } from "@/features/competitor/components/birthdate-field";
import { CsvSampleButton } from "@/features/competitor/components/csv-sample-button";
import { FencerReview } from "@/features/competitor/components/fencer-review";
import { useAddFencerForm } from "@/features/competitor/hooks/use-add-fencer-form";
import type { EventOption } from "@/features/competitor/lib/fencer-draft";
import {
  DIVISION_CHOICES,
  GENDER_OPTIONS,
  RATING_CHOICES,
} from "@/features/competitor/lib/fencer-filters";

interface AddFencerSheetProps {
  tournamentId: string;
  events: EventOption[];
  // Pins the sheet to one event; without it the user picks the event.
  fixedEvent?: EventOption;
}

function AddFencerSheet({ tournamentId, events, fixedEvent }: AddFencerSheetProps) {
  const {
    open,
    setOpen,
    form,
    setForm,
    fileError,
    setFileError,
    review,
    setReview,
    setSaving,
    pending,
    hasRatingYear,
    complete,
    field,
    handleSubmit,
    handleFile,
    handleOpenChange,
  } = useAddFencerForm({ tournamentId, events, fixedEvent });

  const description = fixedEvent
    ? "Enter a fencer in this event."
    : "Enter a fencer in one of this tournament's events.";

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
      title={review ? "Review Fencers" : "Add Fencers"}
      description={description}
      trigger={<Button size="sm" fromDisabled>Add Fencers</Button>}
    >
      {review ? (
        <FencerReview
          tournamentId={tournamentId}
          fencerImport={review}
          events={events}
          fixedEvent={fixedEvent}
          onSavingChange={setSaving}
          onBack={() => setReview(undefined)}
          onDone={() => setOpen(false)}
        />
      ) : (
        <form onSubmit={handleSubmit} className={EMD_FORM_FIELDS}>
          <ImportDropzone
            accept={CSV_ACCEPT}
            title="Already have fencer info?"
            hint={pending ? "Reading…" : ".csv files only"}
            onFile={handleFile}
            error={fileError}
            onReject={() => setFileError("Invalid file")}
            className="rounded-[20px] border-2 border-blue-light"
          >
            <CsvSampleButton />
          </ImportDropzone>
          {!fixedEvent && (
            <SelectField
              label="Event"
              name="event"
              required
              options={events.map(({ id, name }) => ({ value: id, label: name }))}
              value={form.event}
              onValueChange={(event) => setForm({ ...form, event })}
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <TextField label="First name" placeholder="ex. JOHN" required {...field("firstName")} />
            <TextField label="Last name" placeholder="ex. DOE" required {...field("lastName")} />
          </div>
          <TextField label="Club" placeholder="ex. BOSTON BLADE CLUB" {...field("club")} />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Rating"
              name="rating"
              options={RATING_CHOICES}
              value={form.rating}
              onValueChange={(rating) => setForm({ ...form, rating })}
            />
            <TextField
              label="Rating year"
              inputMode="numeric"
              placeholder="ex. 2024"
              maxLength={4}
              required={hasRatingYear}
              disabled={!hasRatingYear}
              {...field("ratingYear")}
              // An unrated fencer sends no year, so don't show one that was typed for an earlier rating.
              value={hasRatingYear ? form.ratingYear : ""}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Gender"
              name="gender"
              required
              options={GENDER_OPTIONS}
              value={form.gender}
              onValueChange={(gender) => setForm({ ...form, gender })}
            />
            <BirthdateField
              value={form.birthdate}
              onValueChange={(birthdate) => setForm({ ...form, birthdate })}
              required
            />
          </div>
          <SelectField
            label="Division"
            name="division"
            placeholder="ex. Div I"
            required
            options={DIVISION_CHOICES}
            value={form.division}
            onValueChange={(division) => setForm({ ...form, division })}
          />
          <Button type="submit" className="w-full" disabled={!complete || pending}>
            Add Fencer
          </Button>
        </form>
      )}
    </Sheet>
  );
}

export { AddFencerSheet };
