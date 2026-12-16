"use client";

import Info from "@mui/icons-material/Info";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import { useId, useState } from "react";

import { Button } from "@/components/primitives/button";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { IconSwap } from "@/components/primitives/icon-swap";
import { MIN_QUERY_LENGTH } from "@/features/location/hooks/use-location-search";

interface LocationFieldProps extends Pick<React.ComponentProps<"input">, "aria-invalid" | "aria-describedby"> {
  label?: string;
  query: string;
  suggestions: { value: string; label: string }[] | null;
  failed: boolean;
  loading: boolean;
  selected: string;
  onChange: (value: string) => void;
  onPick: (value: string) => void;
}

interface ProviderCreditsToggleProps {
  active: boolean;
  controls: string;
  onToggle: () => void;
}

function ProviderCreditsToggle({ active, controls, onToggle }: ProviderCreditsToggleProps) {
  return (
    <Button
      type="button"
      variant={null}
      size={null}
      aria-label="Show data providers"
      aria-expanded={active}
      aria-controls={controls}
      onClick={onToggle}
      className="rounded-full text-neutral-secondary"
    >
      <IconSwap
        active={active}
        icon={<InfoOutlined aria-hidden className="size-4" />}
        activeIcon={<Info aria-hidden className="size-4" />}
      />
    </Button>
  );
}

// Required by the providers' terms whenever their results are shown.
function ProviderCredits({ id }: { id: string }) {
  return (
    <p id={id} className="text-xs font-medium text-neutral-secondary">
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
  );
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
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: LocationFieldProps) {
  const [showCredits, setShowCredits] = useState(false);
  const creditsId = useId();

  return (
    <div className="flex flex-col gap-1">
      <FilterSearchField
        label={label}
        labelEnd={
          <ProviderCreditsToggle
            active={showCredits}
            controls={creditsId}
            onToggle={() => setShowCredits((shown) => !shown)}
          />
        }
        belowLabel={showCredits && <ProviderCredits id={creditsId} />}
        value={query}
        onChange={(event) => onChange(event.target.value)}
        suggestions={suggestions}
        failed={failed}
        loading={loading}
        selected={selected}
        onPick={onPick}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        maxLength={120}
        placeholder={`Search a city or address (${MIN_QUERY_LENGTH}+ characters)`}
        noun="locations"
      />
    </div>
  );
}

export { LocationField };
