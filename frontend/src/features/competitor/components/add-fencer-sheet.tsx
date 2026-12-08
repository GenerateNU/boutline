"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { EMD_FORM_FIELDS } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/events/[eventId]/constants";
import { Button } from "@/components/primitives/button";
import { ImportDropzone } from "@/components/primitives/import-dropzone";
import { SelectField } from "@/components/primitives/select-field";
import { Sheet } from "@/components/primitives/sheet";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { BirthdateField } from "@/features/competitor/components/birthdate-field";
import { CsvSampleButton } from "@/features/competitor/components/csv-sample-button";
import { FencerReview } from "@/features/competitor/components/fencer-review";
import type { EventOption } from "@/features/competitor/lib/fencer-draft";
import {
  DIVISION_CHOICES,
  GENDER_OPTIONS,
  NO_RATING,
  RATING_CHOICES,
} from "@/features/competitor/lib/fencer-filters";
import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { apiRatingYear, isRatingYear } from "@/features/competitor/lib/rating-year";
import { createCompetitor } from "@/features/competitor/services/createCompetitor";
import { readFencerImport, type FencerImport } from "@/features/competitor/services/readFencerImport";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { demoCompetitorsCsv } from "@/features/demo/lib/demo-competitors-csv";
import { ApiError } from "@/services/api-request";
import { errorMessage } from "@/utils/error-message";

const CSV_ACCEPT = { "text/csv": [".csv"] };

const EMPTY_FORM = {
  event: "",
  firstName: "",
  lastName: "",
  gender: "",
  birthdate: "",
  division: "",
  club: "",
  rating: "",
  ratingYear: "",
};

interface AddFencerSheetProps {
  tournamentId: string;
  events: EventOption[];
  // Pins the sheet to one event; without it the user picks the event.
  fixedEvent?: EventOption;
}

function AddFencerSheet({ tournamentId, events, fixedEvent }: AddFencerSheetProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fileError, setFileError] = useState<string>();
  const [review, setReview] = useState<FencerImport>();
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();
  const eventId = fixedEvent?.id ?? form.event;

  const rating = !form.rating || form.rating === NO_RATING ? "U" : form.rating;
  // Any rating but U was earned in some year, and the API keeps it alongside the rating.
  const hasRatingYear = rating !== "U";
  const complete = Boolean(
    eventId &&
      form.firstName.trim() &&
      form.lastName.trim() &&
      form.gender &&
      form.birthdate &&
      form.division &&
      (!hasRatingYear || isRatingYear(form.ratingYear)),
  );

  function field(name: keyof typeof EMPTY_FORM) {
    return {
      value: form[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: event.target.value }),
    };
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        await createCompetitor({
          eventId,
          ...fencerProfileBody(form),
          gender: form.gender,
          birthdate: form.birthdate,
          division: form.division,
          rating,
          ...(hasRatingYear && { ratingYear: apiRatingYear(form.ratingYear) }),
        });
        toast({ description: "Fencer added" });
        router.refresh();
        setForm(EMPTY_FORM);
        setOpen(false);
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  function handleFile(file: File) {
    if (pending) {
      return;
    }
    setFileError(undefined);
    startTransition(async () => {
      try {
        setReview(await readFencerImport(file, { tournamentId, events, fixedEvent }));
      } catch (err) {
        // The file parsed but looking up who's already registered failed, so the file isn't the problem.
        if (err instanceof ApiError) {
          setFileError(`Couldn't check registered fencers: ${errorMessage(err)}`);
          return;
        }
        setFileError(`Invalid file: ${errorMessage(err)}`);
      }
    });
  }

  function handleAutofill() {
    const names = fixedEvent ? [fixedEvent.name] : events.map(({ name }) => name);
    handleFile(new File([demoCompetitorsCsv(names)], "demo-fencers.csv", { type: "text/csv" }));
  }

  function handleOpenChange(next: boolean) {
    if (saving || pending) {
      return;
    }
    if (next) {
      setForm(EMPTY_FORM);
      setFileError(undefined);
      setReview(undefined);
    }
    setOpen(next);
  }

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
          <AutofillButton onAutofill={handleAutofill} disabled={pending} className="self-end" />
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
