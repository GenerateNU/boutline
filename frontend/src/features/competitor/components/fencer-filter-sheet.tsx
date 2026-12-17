"use client";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupItem, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import { useFencerFilters } from "@/features/competitor/hooks/use-fencer-filters";
import { GENDER_OPTIONS, RATING_OPTIONS } from "@/features/competitor/lib/fencer-filters";
import { AGE_OPTIONS, WEAPON_OPTIONS } from "@/features/event/lib/event-filters";

interface FencerFilterSheetProps {
  tournamentId: string;
  // Used to decide if weapon and age category filters should be shown
  scope: "tournament" | "event";
  showClub?: boolean;
}

function FencerFilterSheet({ tournamentId, scope, showClub = true }: FencerFilterSheetProps) {
  const {
    open,
    onOpenChange,
    activeTags,
    clubField,
    weapon,
    setWeapon,
    ageCategory,
    setAgeCategory,
    rating,
    setRating,
    gender,
    setGender,
    reset,
    submit,
  } = useFencerFilters({ tournamentId, scope, showClub });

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
      {activeTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeTags.map((tag) => (
            <Chip key={tag.name} onDismiss={tag.clear} dismissLabel={`Remove ${tag.name}: ${tag.value}`}>
              {tag.name}: {tag.value}
            </Chip>
          ))}
        </div>
      )}

      {showClub && (
        <FilterSearchField
          label="Club"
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
      )}

      {scope === "tournament" && (
        <>
          <ChipGroup label="Weapon" value={weapon} onValueChange={setWeapon}>
            <ChipGroupOptions options={WEAPON_OPTIONS} />
          </ChipGroup>

          <SelectField
            label="Age Category"
            name="ageCategory"
            placeholder="Select age"
            options={AGE_OPTIONS}
            value={ageCategory}
            onValueChange={setAgeCategory}
          />
        </>
      )}

      <SelectField
        label="Rating"
        name="rating"
        placeholder="Select rating"
        options={RATING_OPTIONS}
        value={rating}
        onValueChange={setRating}
      />

      <ChipGroup label="Gender" value={gender} onValueChange={setGender}>
        {GENDER_OPTIONS.map(({ value, label }) => (
          <ChipGroupItem key={value} value={value} className="flex-1">
            {label}
          </ChipGroupItem>
        ))}
      </ChipGroup>
    </FilterSheetDialog>
  );
}

export { FencerFilterSheet };
