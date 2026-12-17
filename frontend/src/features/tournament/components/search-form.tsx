"use client";

import CancelOutlined from "@mui/icons-material/CancelOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";

import { Button } from "@/components/primitives/button";
import {
  Dropdown,
  DropdownMessage,
  DropdownOption,
  DropdownSection,
} from "@/components/primitives/dropdown";
import { IconSwap } from "@/components/primitives/icon-swap";
import { Input } from "@/components/primitives/input";
import { SearchBar } from "@/components/primitives/search-bar";
import { useSearchForm } from "@/features/tournament/hooks/use-search-form";
import { SuggestKind, SearchSuggestSource, SuggestionSectionData } from "@/features/tournament/types/search-suggest";

export interface SearchFormProps {
  action: string;
  label: string;
  placeholder: string;
  defaultValue?: string;
  suggest?: { tournamentId: string; sources: SearchSuggestSource[] };
}

const SECTION_HEADINGS: Record<SuggestKind, { title: string; icon: React.ReactNode }> = {
  fencers: { title: "Fencers", icon: <PersonOutlined aria-hidden /> },
  clubs: { title: "Clubs", icon: <GroupsOutlined aria-hidden /> },
};

// A real GET form, so it still filters before hydration and without
// JavaScript. Once hydrated, typing navigates on a debounce.
function SearchForm({
  action,
  label,
  placeholder,
  defaultValue = "",
  suggest,
}: SearchFormProps) {
  const {
    searchParams,
    isPending,
    value,
    setValue,
    suggestions,
    suggestionsOpen,
    setSuggestionsOpen,
    navigate,
    debouncedNavigate,
    cancelDebouncedNavigate,
    clear,
    pick,
  } = useSearchForm({ defaultValue, suggest });

  return (
    <form
      action={action}
      className="relative flex-1"
      aria-busy={isPending}
      onSubmit={(event) => {
        event.preventDefault();
        cancelDebouncedNavigate();
        navigate(value.trim());
      }}
    >
      {/* Submitting a GET form replaces the whole query string with its own
          fields, so the other current params (e.g. date) ride along as hidden
          inputs. This is the path taken before JS hydrates. */}
      {Array.from(searchParams)
        .filter(([key]) => key !== "q")
        .map(([key, value]) => (
          <Input key={key} type="hidden" name={key} value={value} />
        ))}
      <SearchBar
        aria-label={label}
        name="q"
        type="search"
        placeholder={placeholder}
        value={value}
        expanded={Boolean(suggest) && suggestionsOpen && value.trim() !== ""}
        onChange={(event) => {
          setValue(event.target.value);
          debouncedNavigate(event.target.value.trim());
          if (suggest) {
            suggestions.change(event.target.value);
            setSuggestionsOpen(true);
          }
        }}
        onFocus={() => setSuggestionsOpen(true)}
        onBlur={() => setSuggestionsOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setSuggestionsOpen(false);
          }
        }}
        icon={
          <IconSwap
            active={value !== ""}
            icon={
              <SearchOutlined
                aria-hidden
                data-pending={isPending || undefined}
                className="size-4 text-neutral-secondary transition-opacity data-pending:opacity-40"
              />
            }
            activeIcon={
              <Button
                type="button"
                variant={null}
                size={null}
                aria-label="Clear search"
                onClick={clear}
                className="rounded-full text-neutral-secondary"
              >
                <CancelOutlined aria-hidden />
              </Button>
            }
          />
        }
      >
        <SuggestionDropdown
          sections={suggestions.suggestions}
          failed={suggestions.failed}
          loading={suggestions.loading}
          onPick={pick}
        />
      </SearchBar>
    </form>
  );
}

interface SuggestionDropdownProps {
  sections: SuggestionSectionData[] | null;
  failed: boolean;
  loading: boolean;
  onPick: (source: SearchSuggestSource, name: string) => void;
}

function SuggestionDropdown({ sections, failed, loading, onPick }: SuggestionDropdownProps) {
  const filled = sections?.filter(({ names }) => names.length > 0) ?? [];
  let message: string | null = null;
  if (failed) {
    message = "Couldn’t load suggestions.";
  } else if (loading || sections === null) {
    message = "Searching…";
  } else if (filled.length === 0) {
    message = "No matches.";
  }

  return (
    <Dropdown>
      {message ? (
        <DropdownMessage>{message}</DropdownMessage>
      ) : (
        filled.map((section) => (
          <SuggestionSection key={section.source.kind} section={section} onPick={onPick} />
        ))
      )}
    </Dropdown>
  );
}

interface SuggestionSectionProps {
  section: SuggestionSectionData;
  onPick: (source: SearchSuggestSource, name: string) => void;
}

function SuggestionSection({ section, onPick }: SuggestionSectionProps) {
  const { title, icon } = SECTION_HEADINGS[section.source.kind];

  return (
    <DropdownSection title={title} icon={icon}>
      {section.names.map((name) => (
        <DropdownOption key={name} onClick={() => onPick(section.source, name)}>
          {name}
        </DropdownOption>
      ))}
    </DropdownSection>
  );
}

export { SearchForm };
