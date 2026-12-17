"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { BirthdateField } from "@/features/competitor/components/birthdate-field";
import {
  CHECK_IN_OPTIONS,
  DIVISION_CHOICES,
  GENDER_OPTIONS,
  NO_RATING,
  RATING_CHOICES,
} from "@/features/competitor/lib/fencer-filters";
import { fencerProfileBody } from "@/features/competitor/lib/fencer-profile-body";
import { apiRatingYear, fullRatingYear, isRatingYear } from "@/features/competitor/lib/rating-year";
import { updateCompetitor } from "@/features/competitor/services/update-competitor";
import type { Competitor } from "@/features/competitor/types/competitor";
import { errorMessage } from "@/lib/error-message";

import { EMD_FORM_FIELDS } from "@/features/competitor/constants";

// A fencer always has a rating, so None isn't offered here.
const RATINGS = RATING_CHOICES.filter(({ value }) => value !== NO_RATING);

interface EditFencerFormProps {
  competitor: Competitor;
  onClose: () => void;
}

function EditFencerForm({ competitor, onClose }: EditFencerFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [firstName, setFirstName] = useState(competitor.firstName);
  const [lastName, setLastName] = useState(competitor.lastName);
  const [club, setClub] = useState(competitor.team);
  // "true" is present; the same values as the list filter.
  const wasCheckedIn = String(competitor.checkedInAt !== null);
  const [checkedIn, setCheckedIn] = useState(wasCheckedIn);
  const [rating, setRating] = useState(competitor.rating);
  const [ratingYear, setRatingYear] = useState(fullRatingYear(competitor.ratingYear));
  // Unrated fencers have no rating year. A changed rating needs the year it was earned; an unchanged
  // one may still lack it, as imports often do, and that shouldn't block other edits.
  const hasRatingYear = rating !== "U";
  const ratingYearRequired = hasRatingYear && rating !== competitor.rating;
  const ratingYearInvalid = hasRatingYear && (ratingYearRequired || ratingYear !== "") && !isRatingYear(ratingYear);
  const [gender, setGender] = useState(competitor.gender);
  const [birthdate, setBirthdate] = useState(competitor.birthdate);
  const [division, setDivision] = useState(competitor.division);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { team, primaryClub, ...name } = fencerProfileBody({ firstName, lastName, club });
    startTransition(async () => {
      try {
        await updateCompetitor(competitor.id, {
          ...name,
          ...(club !== competitor.team && { team, primaryClub }),
          rating,
          ...(hasRatingYear && ratingYear !== "" && { ratingYear: apiRatingYear(ratingYear) }),
          gender,
          birthdate,
          division,
          ...(checkedIn !== wasCheckedIn && { checkedIn: checkedIn === "true" }),
        });
        toast({ description: "Fencer updated" });
        router.refresh();
        onClose();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className={EMD_FORM_FIELDS}>
      <div className="grid grid-cols-2 gap-3">
        <TextField label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
        <TextField label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
      </div>
      {/* Radix reports "" when the chosen option is clicked again; keep the current choice. */}
      <ChipGroup label="Check in Status" value={checkedIn} onValueChange={(value) => value && setCheckedIn(value)}>
        <ChipGroupOptions options={CHECK_IN_OPTIONS} />
      </ChipGroup>
      <TextField label="Club" value={club} onChange={(e) => setClub(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Rating"
          name="rating"
          side="top"
          options={RATINGS}
          value={rating}
          onValueChange={(value) => {
            // A new rating was earned in a different year, so the old year can't carry over.
            if (value !== rating) {
              setRatingYear("");
            }
            setRating(value);
          }}
        />
        <TextField
          label="Rating year"
          inputMode="numeric"
          placeholder="ex. 2024"
          maxLength={4}
          value={hasRatingYear ? ratingYear : ""}
          onChange={(e) => setRatingYear(e.target.value)}
          required={ratingYearRequired}
          disabled={!hasRatingYear}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Gender"
          name="gender"
          side="top"
          options={GENDER_OPTIONS}
          value={gender}
          onValueChange={setGender}
        />
        <BirthdateField value={birthdate} onValueChange={setBirthdate} required />
      </div>
      <SelectField
        label="Division"
        name="division"
        placeholder="ex. Div I"
        options={DIVISION_CHOICES.includes(competitor.division) ? DIVISION_CHOICES : [competitor.division, ...DIVISION_CHOICES]}
        value={division}
        onValueChange={setDivision}
      />
      <ModalFooter>
        <Button type="submit" disabled={pending || !firstName.trim() || !lastName.trim() || !birthdate || ratingYearInvalid}>
          Confirm edits
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
      </ModalFooter>
    </form>
  );
}

interface EditFencerDialogProps {
  competitor: Competitor | null;
  onOpenChange: (open: boolean) => void;
}

function EditFencerDialog({ competitor, onOpenChange }: EditFencerDialogProps) {
  return (
    <Modal open={competitor !== null} onOpenChange={onOpenChange} title="Edit Fencer Information">
      {competitor && (
        <EditFencerForm key={competitor.id} competitor={competitor} onClose={() => onOpenChange(false)} />
      )}
    </Modal>
  );
}

export { EditFencerDialog };
