"use client";

import GroupOutlined from "@mui/icons-material/GroupOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import { ReactNode, useRef, useState } from "react";

import { Dropdown, DropdownOption, DropdownSection } from "@/components/primitives/dropdown";
import { SearchBar } from "@/components/primitives/search-bar";

import { poolSearchSuggestions } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_lib/pool-search-suggestions";
import { Suggestion } from "@/components/primitives/filter-search-field";
import type { PoolFilterOptions, PoolFilters } from "../_types/pool-filters";

export type PoolSearchPick = keyof Pick<PoolFilters, "fencer" | "club">;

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const { fencers, clubs } = poolSearchSuggestions(options, value);
  const groups = [
    { filter: "fencer" as const, title: "Fencers", icon: <PersonOutlined aria-hidden />, suggestions: fencers },
    { filter: "club" as const, title: "Clubs", icon: <GroupOutlined aria-hidden />, suggestions: clubs },
  ].filter(({ suggestions }) => suggestions.length > 0);

  function pick(filter: PoolSearchPick, suggestion: string) {
    onPick(filter, suggestion);
    // A pointer pick leaves focus in the input (the results swallow mousedown), so blurring
    // closes the list and drops the phone keyboard. A keyboard pick has focus on the option,
    // so focus goes back to the input with the list held shut until the next keystroke.
    if (document.activeElement === inputRef.current) {
      inputRef.current?.blur();
      return;
    }
    setDismissed(true);
    inputRef.current?.focus();
  }

  return (
    <SearchBar
      ref={inputRef}
      type="search"
      aria-label="Search fencers or clubs"
      placeholder="Search fencers or clubs"
      value={value}
      expanded={dismissed ? false : undefined}
      onChange={(event) => {
        setDismissed(false);
        onChange(event.target.value);
      }}
      onBlur={() => setDismissed(false)}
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
