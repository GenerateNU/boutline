import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { searchCompetitors } from "@/features/competitor/services/search-competitors";
import { searchTeams } from "@/features/competitor/services/search-teams";
import { DEBOUNCE_MS, SUGGESTION_LIMIT } from "@/features/tournament/constants";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { SuggestKind, SearchSuggestSource, SuggestionSectionData } from "@/features/tournament/types/search-suggest";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { useSearchSuggestions } from "@/hooks/use-search-suggestions";

interface SearchFormOptions {
  defaultValue: string;
  suggest?: { tournamentId: string; sources: SearchSuggestSource[] };
}

async function loadNames(kind: SuggestKind, tournamentId: string, term: string) {
  if (kind === "clubs") {
    const result = await searchTeams(tournamentId, SUGGESTION_LIMIT, term);
    return result.data.map(({ name }) => name);
  }
  const result = await searchCompetitors(tournamentId, SUGGESTION_LIMIT, term);
  return result.data.map(({ firstName, lastName }) => `${firstName} ${lastName}`);
}

export function useSearchForm({ defaultValue, suggest }: SearchFormOptions) {
  const router = useRouter();
  const pathname = usePathname();
  const { searchParams, setFilters, isPending } = useTournamentFilters();
  const [value, setValue] = useState(defaultValue);
  const [syncedDefaultValue, setSyncedDefaultValue] = useState(defaultValue);
  const [sentSearch, setSentSearch] = useState(defaultValue);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const suggestions = useSearchSuggestions<SuggestionSectionData>((term) =>
    Promise.all(
      (suggest?.sources ?? []).map(async (source) => ({
        source,
        names: await loadNames(source.kind, suggest?.tournamentId ?? "", term),
      })),
    ),
  );

  // Follows the URL when its query changes from elsewhere (e.g. navigating
  // back), but not when it is only catching up to a search this field sent,
  // or it would overwrite whatever was typed since. Adjusted during render,
  // not an effect, so it lands before the stale value paints.
  if (defaultValue !== syncedDefaultValue) {
    setSyncedDefaultValue(defaultValue);
    if (defaultValue !== sentSearch) {
      setValue(defaultValue);
    }
  }

  const navigate = (search: string) => {
    setSentSearch(search);
    setFilters({ q: search });
  };
  const [debouncedNavigate, cancelDebouncedNavigate] = useDebouncedCallback(
    navigate,
    DEBOUNCE_MS,
  );

  const clear = () => {
    setValue("");
    cancelDebouncedNavigate();
    navigate("");
    suggestions.clear();
    setSuggestionsOpen(false);
  };

  const change = (next: string) => {
    setValue(next);
    debouncedNavigate(next.trim());
    if (suggest) {
      suggestions.change(next);
      setSuggestionsOpen(true);
    }
  };

  const submit = () => {
    cancelDebouncedNavigate();
    navigate(value.trim());
  };

  const pick = (source: SearchSuggestSource, name: string) => {
    cancelDebouncedNavigate();
    setSuggestionsOpen(false);
    if (source.kind === "clubs") {
      router.push(`${source.href}/${encodeURIComponent(name)}`);
      return;
    }
    // On the same page, keep the other filters and only change the search.
    if (source.href === pathname) {
      setValue(name);
      navigate(name);
      return;
    }
    router.push(`${source.href}?q=${encodeURIComponent(name)}`);
  };

  return {
    hiddenParams: Array.from(searchParams).filter(([key]) => key !== "q"),
    isPending,
    value,
    suggestions,
    suggestionsOpen,
    openSuggestions: () => setSuggestionsOpen(true),
    closeSuggestions: () => setSuggestionsOpen(false),
    change,
    submit,
    clear,
    pick,
  };
}
