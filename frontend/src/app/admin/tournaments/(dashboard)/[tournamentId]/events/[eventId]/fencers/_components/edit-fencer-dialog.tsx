"use client";

import { Button } from "@/components/primitives/button";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { BirthdateField } from "@/features/competitor/components/birthdate-field";
import { CHECK_IN_OPTIONS, DIVISION_CHOICES, GENDER_OPTIONS } from "@/features/competitor/lib/fencer-filters";
import type { Competitor } from "@/features/competitor/types/competitor";

import { EMD_FORM_FIELDS } from "@/features/competitor/constants";
import { useEditFencer } from "../_hooks/use-edit-fencer";
import { RATINGS } from "../constants";

interface EditFencerFormProps {
  competitor: Competitor;
  onClose: () => void;
}

function EditFencerForm({ competitor, onClose }: EditFencerFormProps) {
  const {
    pending,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    club,
    setClub,
    checkedIn,
    setCheckedIn,
    rating,
    changeRating,
    ratingYear,
    setRatingYear,
    hasRatingYear,
    ratingYearRequired,
    ratingYearInvalid,
    gender,
    setGender,
    birthdate,
    setBirthdate,
    division,
    setDivision,
    handleSubmit,
  } = useEditFencer(competitor, onClose);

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
          onValueChange={changeRating}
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
