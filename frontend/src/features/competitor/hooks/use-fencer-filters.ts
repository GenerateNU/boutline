import { useState } from "react";

import { SUGGESTION_LIMIT } from "@/features/competitor/constants";
import { GENDER_OPTIONS, RATING_OPTIONS, optionLabel } from "@/features/competitor/lib/fencer-filters";
import { searchTeams } from "@/features/competitor/services/search-teams";
import { AGE_OPTIONS, WEAPON_OPTIONS } from "@/features/event/lib/event-filters";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { useFilterSearch } from "@/hooks/use-filter-search";

interface FencerFiltersOptions {
  tournamentId: string;
  scope: "tournament" | "event";
  showClub: boolean;
}

export function useFencerFilters({ tournamentId, scope, showClub }: FencerFiltersOptions) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [weapon, setWeapon] = useState("");
  const [ageCategory, setAgeCategory] = useState("");
  const [rating, setRating] = useState("");
  const [gender, setGender] = useState("");

  const clubField = useFilterSearch(async (term) => {
    const result = await searchTeams(tournamentId, SUGGESTION_LIMIT, term);
    return result.data.map(({ name }) => ({ value: name, label: name }));
  });

  const tournamentOnlyTags =
    scope === "tournament"
      ? [
          {
            name: "Weapon",
            value: weapon && optionLabel(WEAPON_OPTIONS, weapon),
            clear: () => setWeapon(""),
          },
          {
            name: "Age Category",
            value: ageCategory && optionLabel(AGE_OPTIONS, ageCategory),
            clear: () => setAgeCategory(""),
          },
        ]
      : [];

  const activeTags = [
    { name: "Club", value: clubField.value, clear: () => clubField.reset() },
    ...tournamentOnlyTags,
    { name: "Rating", value: rating && optionLabel(RATING_OPTIONS, rating), clear: () => setRating("") },
    { name: "Gender", value: gender && optionLabel(GENDER_OPTIONS, gender), clear: () => setGender("") },
  ].filter((tag) => tag.value);

  function onOpenChange(next: boolean) {
    // Each open starts from the filters in the URL, so closing without
    // "Show Fencers" throws the unsaved picks away.
    if (next) {
      clubField.reset(showClub ? (searchParams.get("team") ?? "") : "");
      // At event scope these stay empty, so submitting strips any stale params from the URL.
      setWeapon(scope === "tournament" ? (searchParams.get("weapon") ?? "") : "");
      setAgeCategory(scope === "tournament" ? (searchParams.get("ageCategory") ?? "") : "");
      setRating(searchParams.get("rating") ?? "");
      setGender(searchParams.get("gender") ?? "");
    }
    setOpen(next);
  }

  function reset() {
    clubField.reset();
    setWeapon("");
    setAgeCategory("");
    setRating("");
    setGender("");
  }

  function submit() {
    setFilters({ team: clubField.submitValue(), weapon, ageCategory, rating, gender });
    setOpen(false);
  }

  return {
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
  };
}
