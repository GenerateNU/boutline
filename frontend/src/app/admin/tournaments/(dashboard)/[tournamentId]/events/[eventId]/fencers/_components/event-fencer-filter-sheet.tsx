"use client";

import { useState } from "react";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { GENDER_OPTIONS, optionLabel } from "@/features/competitor/lib/fencer-filters";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";
import { apiRequest } from "@/services/api-request";
import type { TeamListResult } from "@/types/competitor";

import { EMD_FORM_FIELDS } from "../../_components/emd-form-fields";
import { CHECK_IN_OPTIONS } from "../_lib/check-in-filter";
import { DIVISION_CHOICES } from "../_lib/division-choices";
import { NO_RATING, RATING_CHOICES } from "../_lib/rating-choices";

const SUGGESTION_LIMIT = 10;

interface EventFencerFilterSheetProps {
  tournamentId: string;
}

// The dashboard's fencer filter: check-in, club, rating, gender, birth date and division, each kept in
// the URL. Name search stays in the page's search bar.
function EventFencerFilterSheet({ tournamentId }: EventFencerFilterSheetProps) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [checkedIn, setCheckedIn] = useState("");
  const [rating, setRating] = useState("");
  const [gender, setGender] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [division, setDivision] = useState("");

  const clubField = useFilterSearch(async (term) => {
    const query = new URLSearchParams({ limit: String(SUGGESTION_LIMIT), q: term });
    const result = await apiRequest<TeamListResult>(`/tournaments/${encodeURIComponent(tournamentId)}/teams?${query}`);
    return result.data.map(({ name: team }) => ({ value: team, label: team }));
  });

  const activeTags = [
    { name: "Check in", value: checkedIn && optionLabel(CHECK_IN_OPTIONS, checkedIn), clear: () => setCheckedIn("") },
    { name: "Club", value: clubField.value, clear: () => clubField.reset() },
    { name: "Rating", value: rating, clear: () => setRating("") },
    { name: "Gender", value: optionLabel(GENDER_OPTIONS, gender), clear: () => setGender("") },
    { name: "Birth date", value: birthdate, clear: () => setBirthdate("") },
    { name: "Division", value: division, clear: () => setDivision("") },
  ].filter((tag) => tag.value);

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
          setCheckedIn(searchParams.get("checkedIn") ?? "");
          clubField.reset(searchParams.get("team") ?? "");
          setRating(searchParams.get("rating") ?? "");
          setGender(searchParams.get("gender") ?? "");
          setBirthdate(searchParams.get("birthdate") ?? "");
          setDivision(searchParams.get("division") ?? "");
        }
        setOpen(next);
      }}
      triggerLabel="Filter fencers"
      description="Narrow the fencer list"
      submitLabel="Show Fencers"
      onReset={reset}
      onSubmit={() => {
        setFilters({ checkedIn, team: clubField.submitValue(), rating, gender, birthdate, division });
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
          <TextField
            label="Birth date"
            type="date"
            value={birthdate}
            onChange={(event) => setBirthdate(event.target.value)}
          />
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

export { EventFencerFilterSheet };
