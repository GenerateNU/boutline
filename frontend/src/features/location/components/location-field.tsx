"use client";

import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { MIN_QUERY_LENGTH } from "@/features/location/hooks/use-location-search";

interface LocationFieldProps {
  label?: string;
  query: string;
  suggestions: { value: string; label: string }[] | null;
  failed: boolean;
  loading: boolean;
  selected: string;
  onChange: (value: string) => void;
  onPick: (value: string) => void;
}

// Pick-only on purpose: free text has no coordinates, so committing it would
// produce a location nothing can measure from.
function LocationField({
  label = "Location",
  query,
  suggestions,
  failed,
  loading,
  selected,
  onChange,
  onPick,
}: LocationFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <FilterSearchField
        label={label}
        value={query}
        onChange={(event) => onChange(event.target.value)}
        suggestions={suggestions}
        failed={failed}
        loading={loading}
        selected={selected}
        onPick={onPick}
        maxLength={120}
        placeholder={`Search a city or address (${MIN_QUERY_LENGTH}+ characters)`}
        noun="locations"
      />
      {/* Required by the provider's terms whenever its results are shown. */}
      <p className="text-xs font-medium text-neutral-secondary">
        Locations from{" "}
        <a
          href="https://www.geoapify.com/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          Geoapify
        </a>{" "}
        and{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          OpenStreetMap
        </a>
        .
      </p>
    </div>
  );
}

export { LocationField };
