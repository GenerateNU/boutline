"use client";

import Info from "@mui/icons-material/Info";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import { useId, useState } from "react";

import { Button } from "@/components/primitives/button";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { IconSwap } from "@/components/primitives/icon-swap";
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
  const [showCredits, setShowCredits] = useState(false);
  const creditsId = useId();

  return (
    <div className="flex flex-col gap-1">
      <FilterSearchField
        label={label}
        labelEnd={
          <Button
            type="button"
            variant={null}
            size={null}
            aria-label="Show data providers"
            aria-expanded={showCredits}
            aria-controls={creditsId}
            onClick={() => setShowCredits((shown) => !shown)}
            className="rounded-full text-neutral-secondary"
          >
            <IconSwap
              active={showCredits}
              icon={<InfoOutlined aria-hidden className="size-4" />}
              activeIcon={<Info aria-hidden className="size-4" />}
            />
          </Button>
        }
        belowLabel={
          showCredits && (
            // Required by the provider's terms whenever its results are shown.
            <p id={creditsId} className="text-xs font-medium text-neutral-secondary">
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
          )
        }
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
    </div>
  );
}

export { LocationField };
