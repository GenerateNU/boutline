"use client";

import { useState } from "react";

import { EMD_FORM_FIELDS } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/events/[eventId]/constants";
import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import {
  CHECK_IN_OPTIONS,
  DIVISION_CHOICES,
  GENDER_OPTIONS,
  NO_RATING,
  RATING_CHOICES,
  optionLabel,
  parseBirthdateFilter,
} from "@/features/competitor/lib/fencer-filters";
import { listTeams } from "@/features/competitor/services/listTeams";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";

import { BirthdateField } from "./birthdate-field";

const SUGGESTION_LIMIT = 10;

interface AdminFencerFilterSheetProps {
  tournamentId: string;
}

// The dashboard's fencer filter: check-in, club, rating, gender, birth date and division, each kept in
// the URL. Name search stays in the page's search bar; the sheet only shows it as a removable chip.
function AdminFencerFilterSheet({ tournamentId }: AdminFencerFilterSheetProps) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [checkedIn, setCheckedIn] = useState("");
  const [rating, setRating] = useState("");
  const [gender, setGender] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [division, setDivision] = useState("");

  const clubField = useFilterSearch(async (term) => {
    const result = await listTeams(tournamentId, SUGGESTION_LIMIT, 0, term);
    return result.data.map(({ name: team }) => ({ value: team, label: team }));
  });

  const activeTags = [
    { name: "Fencer", value: search, clear: () => setSearch("") },
    { name: "Check in", value: checkedIn && optionLabel(CHECK_IN_OPTIONS, checkedIn), clear: () => setCheckedIn("") },
    { name: "Club", value: clubField.value, clear: () => clubField.reset() },
    { name: "Rating", value: rating, clear: () => setRating("") },
    { name: "Gender", value: optionLabel(GENDER_OPTIONS, gender), clear: () => setGender("") },
    { name: "Birth date", value: birthdate, clear: () => setBirthdate("") },
    { name: "Division", value: division, clear: () => setDivision("") },
  ].filter((tag) => tag.value);

  // Keeps the search, which belongs to the page's search bar.
  function reset() {
    setCheckedIn("");
    clubField.reset();
    setRating("");
    setGender("");
    setBirthdate("");
    setDivision("");
  }

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={(next) => {
        // Each open starts from the URL, so closing without Show Fencers drops unsaved picks.
        if (next) {
          setSearch(searchParams.get("q") ?? "");
          setCheckedIn(searchParams.get("checkedIn") ?? "");
          clubField.reset(searchParams.get("team") ?? "");
          setRating(searchParams.get("rating") ?? "");
          setGender(searchParams.get("gender") ?? "");
          setBirthdate(parseBirthdateFilter(searchParams.get("birthdate") ?? "") ?? "");
          setDivision(searchParams.get("division") ?? "");
        }
        setOpen(next);
      }}
      triggerLabel="Filter fencers"
      description="Narrow the fencer list"
      submitLabel="Show Fencers"
      onReset={reset}
      onSubmit={() => {
        setFilters({ q: search, checkedIn, team: clubField.submitValue(), rating, gender, birthdate, division });
        setOpen(false);
      }}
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
