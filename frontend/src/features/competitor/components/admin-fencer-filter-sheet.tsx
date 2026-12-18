"use client";

import { EMD_FORM_FIELDS } from "@/features/competitor/constants";
import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import { useAdminFencerFilters } from "@/features/competitor/hooks/use-admin-fencer-filters";
import {
  CHECK_IN_OPTIONS,
  DIVISION_CHOICES,
  GENDER_OPTIONS,
  NO_RATING,
  RATING_CHOICES,
} from "@/features/competitor/lib/fencer-filters";

import { BirthdateField } from "./birthdate-field";

interface AdminFencerFilterSheetProps {
  tournamentId: string;
}

function AdminFencerFilterSheet({ tournamentId }: AdminFencerFilterSheetProps) {
  const {
    open,
    onOpenChange,
    activeTags,
    checkedIn,
    setCheckedIn,
    clubField,
    rating,
    setRating,
    gender,
    setGender,
    birthdate,
    setBirthdate,
    division,
    setDivision,
    reset,
    submit,
  } = useAdminFencerFilters(tournamentId);

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={onOpenChange}
      triggerLabel="Filter fencers"
      description="Narrow the fencer list"
      submitLabel="Show Fencers"
      onReset={reset}
      onSubmit={submit}
    >
      <div className={EMD_FORM_FIELDS}>
        {activeTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activeTags.map((tag) => (
              <Chip key={tag.name} onDismiss={tag.clear} dismissLabel={`Remove ${tag.name}: ${tag.value}`}>
                {tag.name}: {tag.value}
              </Chip>
            ))}
          </div>
        )}
        <ChipGroup label="Check in Status" value={checkedIn} onValueChange={setCheckedIn}>
          <ChipGroupOptions options={CHECK_IN_OPTIONS} />
        </ChipGroup>
        <FilterSearchField
          label="Club"
          placeholder="Search clubs"
          value={clubField.query}
          onChange={(event) => clubField.change(event.target.value)}
          suggestions={clubField.suggestions}
          failed={clubField.failed}
          loading={clubField.loading}
          selected={clubField.value}
          onPick={clubField.pick}
          onCommitText={clubField.commitText}
          maxLength={120}
          noun="clubs"
        />
        <SelectField
          label="Rating"
          name="rating"
          side="top"
          options={RATING_CHOICES}
          value={rating}
          // None clears the filter, putting the placeholder back.
          onValueChange={(value) => setRating(value === NO_RATING ? "" : value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Gender"
            name="gender"
            side="top"
            placeholder="ex. Male"
            options={GENDER_OPTIONS}
            value={gender}
            onValueChange={setGender}
          />
          <BirthdateField value={birthdate} onValueChange={setBirthdate} />
        </div>
        <SelectField
          label="Division"
          name="division"
          options={DIVISION_CHOICES}
          value={division}
          onValueChange={setDivision}
        />
      </div>
    </FilterSheetDialog>
  );
}

export { AdminFencerFilterSheet };
