"use client";

import GroupOutlined from "@mui/icons-material/GroupOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import { ReactNode } from "react";

import { Dropdown, DropdownOption, DropdownSection } from "@/components/primitives/dropdown";
import { SearchBar } from "@/components/primitives/search-bar";

import { poolSearchSuggestions } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_lib/pool-search-suggestions";
import { Suggestion } from "@/components/primitives/filter-search-field";
import type { PoolFilterOptions } from "../_types/pool-filters";
import { usePoolSearch } from "../_hooks/use-pool-search";
import { PoolSearchPick } from "../_types/pool-search-pick";

interface PoolSearchProps {
  value: string;
  onChange: (value: string) => void;
  // A picked suggestion becomes that filter rather than search text.
  onPick: (filter: PoolSearchPick, value: string) => void;
  options: PoolFilterOptions;
}

interface SuggestionGroupProps {
  title: string;
  icon: ReactNode;
  suggestions: Suggestion[];
  onPick: (suggestion: string) => void;
}

function SuggestionGroup({ title, icon, suggestions, onPick }: SuggestionGroupProps) {
  return (
    <DropdownSection title={title} icon={icon}>
      {suggestions.map((suggestion) => (
        <DropdownOption key={suggestion.value} onClick={() => onPick(suggestion.value)}>
          {suggestion.label}
        </DropdownOption>
      ))}
    </DropdownSection>
  );
}

export function PoolSearch({ value, onChange, onPick, options }: PoolSearchProps) {
  const { inputRef, dismissed, pick, handleChange, handleBlur } = usePoolSearch(onChange, onPick);
  const { fencers, clubs } = poolSearchSuggestions(options, value);
  const groups = [
    { filter: "fencer" as const, title: "Fencers", icon: <PersonOutlined aria-hidden />, suggestions: fencers },
    { filter: "club" as const, title: "Clubs", icon: <GroupOutlined aria-hidden />, suggestions: clubs },
  ].filter(({ suggestions }) => suggestions.length > 0);

  return (
    <SearchBar
      ref={inputRef}
      type="search"
      aria-label="Search fencers or clubs"
      placeholder="Search fencers or clubs"
      value={value}
      expanded={dismissed ? false : undefined}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className="flex-1"
    >
      {groups.length > 0 && (
        <Dropdown>
          {groups.map(({ filter, title, icon, suggestions }) => (
            <SuggestionGroup
              key={title}
              title={title}
              icon={icon}
              suggestions={suggestions}
              onPick={(suggestion) => pick(filter, suggestion)}
            />
          ))}
        </Dropdown>
      )}
    </SearchBar>
  );
}
