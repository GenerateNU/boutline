"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { ImportDropzone } from "@/components/primitives/import-dropzone";
import { SelectField } from "@/components/primitives/select-field";
import { Sheet } from "@/components/primitives/sheet";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { GENDER_OPTIONS } from "@/features/competitor/lib/fencer-filters";
import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { createCompetitor } from "@/features/competitor/services/createCompetitor";
import { errorMessage } from "@/utils/error-message";

import { EMD_FORM_FIELDS } from "../../constants";
import { DIVISION_CHOICES, NO_RATING, RATING_CHOICES } from "../constants";
import { apiRatingYear, isRatingYear } from "../_lib/rating-year";
import { importFencers } from "../_services/import-fencers";
import { BirthdateField } from "./birthdate-field";

const CSV_ACCEPT = { "text/csv": [".csv"] };

const EMPTY_FORM = {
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
  eventId: string;
}

function AddFencerSheet({ eventId }: AddFencerSheetProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fileError, setFileError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const rating = !form.rating || form.rating === NO_RATING ? "U" : form.rating;
  // Any rating but U was earned in some year, and the API keeps it alongside the rating.
  const hasRatingYear = rating !== "U";
  const complete = Boolean(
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
        const { added, skipped, rejected } = await importFencers(file, eventId);
        const skippedNote = skipped > 0 ? ` Skipped ${skipped} invalid or duplicate rows.` : "";
        const rejectedNote = rejected.length > 0 ? ` Rejected: ${rejected.join("; ")}.` : "";
        toast({ description: `Added ${added} fencers from ${file.name}.${skippedNote}${rejectedNote}` });
        setOpen(false);
      } catch (err) {
        toast({ description: errorMessage(err) });
      } finally {
        router.refresh();
      }
    });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !pending && setOpen(next)}
      title="Add Fencers"
      description="Enter a fencer in this event."
      trigger={<Button size="sm">Add Fencers</Button>}
    >
      <form onSubmit={handleSubmit} className={EMD_FORM_FIELDS}>
        <ImportDropzone
          accept={CSV_ACCEPT}
          title="Already have fencer info?"
          hint={pending ? "Importing…" : ".csv files only"}
          onFile={handleFile}
          error={fileError}
          onReject={() => setFileError("Invalid file")}
          className="rounded-[20px] border-2 border-blue-light"
        />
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
    </Sheet>
  );
}

export { AddFencerSheet };
