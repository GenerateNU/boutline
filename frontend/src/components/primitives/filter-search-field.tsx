import SearchOutlined from "@mui/icons-material/SearchOutlined";
import { useId } from "react";

import {
  Dropdown,
  DropdownMessage,
  DropdownOption,
  DropdownSection,
} from "@/components/primitives/dropdown";
import { Input } from "@/components/primitives/input";
import { Loading } from "@/components/primitives/loading";

interface Suggestion {
  value: string;
  label: string;
}

interface SuggestionListProps {
  suggestions: Suggestion[] | null;
  failed: boolean;
  loading?: boolean;
  selected: string;
  onPick: (value: string) => void;
  // Plural noun for the messages, e.g. "clubs" → "No clubs match."
  noun: string;
}

interface FilterSearchFieldProps
  extends Omit<React.ComponentProps<"input">, "type" | "children" | "onKeyDown">,
    SuggestionListProps {
  label: string;
  // Rendered right-aligned on the label's baseline, e.g. a provider-credits toggle.
  labelEnd?: React.ReactNode;
  // Rendered between the label row and the input box, e.g. toggled provider credits.
  belowLabel?: React.ReactNode;
  // Opt in to free text. Enter commits the trimmed box contents as the filter
  // value; omit it to keep the field pick-only.
  onCommitText?: (text: string) => void;
}

function FilterSearchField({
  label,
  labelEnd,
  belowLabel,
  suggestions,
  failed,
  loading,
  selected,
  onPick,
  noun,
  onCommitText,
  ...inputProps
}: FilterSearchFieldProps) {
  const generatedId = useId();
  const inputId = inputProps.id ?? generatedId;
  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") {
      return;
    }
    // Stop Enter from submitting the whole form
    event.preventDefault();
    // Enter doesn't mean submit if composing text (e.g. IME)
    if (event.nativeEvent.isComposing) {
      return;
    }
    const trimmed = event.currentTarget.value.trim();
    if (onCommitText && trimmed) {
      onCommitText(trimmed);
    }
  }

  return (
    <div data-slot="filter-search-field" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-obsidian">{label}</p>
        {labelEnd}
      </div>
      {belowLabel}
      <div className="relative">
        {/* The input is only a line tall; making the whole box its label lets a click anywhere in it focus the input. */}
        <label
          htmlFor={inputId}
          className="flex cursor-text items-center gap-3 rounded-[12px] border border-outline bg-background px-4 py-3 shadow-sm focus-within:ring-2 focus-within:ring-ring"
        >
          <Input
            type="search"
            aria-label={label}
            placeholder={`Search ${label.toLowerCase()}`}
            {...inputProps}
            id={inputId}
            onKeyDown={handleKeyDown}
            className="h-5 flex-1 rounded-none border-0 px-0 text-obsidian shadow-none placeholder:text-neutral-secondary focus-visible:ring-0"
          />
          <SearchOutlined aria-hidden className="size-4.5 shrink-0 text-neutral-secondary" />
        </label>
        <SuggestionList
          suggestions={suggestions}
          failed={failed}
          loading={loading}
          selected={selected}
          onPick={onPick}
          noun={noun}
        />
      </div>
    </div>
  );
}

const OVERLAY_CLASS_NAME =
  "absolute top-full right-0 left-0 z-10 mt-2 max-h-60 overflow-y-auto";

function SuggestionList({ suggestions, failed, loading, selected, onPick, noun }: SuggestionListProps) {
  if (failed) {
    return (
      <Dropdown className={OVERLAY_CLASS_NAME}>
        <DropdownMessage>{`Couldn’t load ${noun}.`}</DropdownMessage>
      </Dropdown>
    );
  }
  if (loading) {
    return (
      <Dropdown className={OVERLAY_CLASS_NAME}>
        <Loading className="py-2" />
      </Dropdown>
    );
  }
  // null while nothing has been searched, so nothing shows until the user types.
  if (suggestions === null) {
    return null;
  }
  if (suggestions.length === 0) {
    return (
      <Dropdown className={OVERLAY_CLASS_NAME}>
        <DropdownMessage>{`No ${noun} match.`}</DropdownMessage>
      </Dropdown>
    );
  }
  return (
    <Dropdown className={OVERLAY_CLASS_NAME}>
      <DropdownSection>
        {suggestions.map(({ value, label }) => (
          <DropdownOption key={value} selected={value === selected} onClick={() => onPick(value)}>
            {label}
          </DropdownOption>
        ))}
      </DropdownSection>
    </Dropdown>
  );
}

export { FilterSearchField, type Suggestion };
