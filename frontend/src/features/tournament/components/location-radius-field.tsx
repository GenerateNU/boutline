"use client";

import MyLocationOutlined from "@mui/icons-material/MyLocationOutlined";

import { Button } from "@/components/primitives/button";
import { Slider } from "@/components/primitives/slider";
import { LocationField } from "@/features/location/components/location-field";
import { MAX_RADIUS_MI, MIN_RADIUS_MI } from "@/features/tournament/lib/tournament-filters";
import type { GeolocationStatus } from "@/lib/hooks/use-geolocation";

const RADIUS_STEP_MI = 10;

interface Anchor {
  label: string;
  point: string;
}

interface LocationQuery {
  query: string;
  suggestions: { value: string; label: string }[] | null;
  failed: boolean;
  loading: boolean;
  change: (value: string) => void;
}

interface LocationRadiusFieldProps {
  location: LocationQuery;
  searchedLabel: string;
  anchor: Anchor | null;
  message?: string;
  radius: number;
  onRadiusChange: (radius: number) => void;
  geoStatus: GeolocationStatus;
  onPick: (id: string) => void;
  onRequestMyLocation: () => void;
}

function LocationRadiusField({
  location,
  searchedLabel,
  anchor,
  message,
  radius,
  onRadiusChange,
  geoStatus,
  onPick,
  onRequestMyLocation,
}: LocationRadiusFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <LocationField
        query={location.query}
        suggestions={location.suggestions}
        failed={location.failed}
        loading={location.loading}
        selected={searchedLabel}
        onChange={location.change}
        onPick={onPick}
      />
      <Button
        // Inside the sheet's form, so it has to say it is not the submit.
        type="button"
        variant="text"
        className="self-start"
        disabled={geoStatus === "locating"}
        onClick={onRequestMyLocation}
      >
        <MyLocationOutlined className="size-4" />
        Use my location
      </Button>
      {message && <p className="text-xs text-neutral-secondary">{message}</p>}

      <div className="flex flex-col gap-2">
        <p className="text-sm text-obsidian">
          {anchor ? `Within ${radius} mi of ${anchor.label}` : "Distance"}
        </p>
        <div className="px-5 pt-10 pb-2">
          <Slider
            aria-label="Distance"
            unit="mi"
            showValue
            disabled={!anchor}
            min={MIN_RADIUS_MI}
            max={MAX_RADIUS_MI}
            step={RADIUS_STEP_MI}
            value={[radius]}
            onValueChange={([next]) => onRadiusChange(next)}
          />
        </div>
      </div>
    </div>
  );
}

export { LocationRadiusField };
