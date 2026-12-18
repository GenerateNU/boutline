import { useState } from "react";

import { SUGGESTION_LIMIT } from "@/features/competitor/constants";
import {
  CHECK_IN_OPTIONS,
  GENDER_OPTIONS,
  optionLabel,
  parseBirthdateFilter,
} from "@/features/competitor/lib/fencer-filters";
import { listTeams } from "@/features/competitor/services/list-teams";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { useFilterSearch } from "@/hooks/use-filter-search";

// Name search belongs to the page's search bar; the sheet only shows it as a removable chip.
export function useAdminFencerFilters(tournamentId: string) {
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

  function onOpenChange(next: boolean) {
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
  }

  function submit() {
    setFilters({ q: search, checkedIn, team: clubField.submitValue(), rating, gender, birthdate, division });
    setOpen(false);
  }

  return {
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
  };
}
