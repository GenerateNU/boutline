"use client";

import MyLocationOutlined from "@mui/icons-material/MyLocationOutlined";
import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { Slider } from "@/components/primitives/slider";
import { LocationField } from "@/features/location/components/location-field";
import { useLocationSearch } from "@/features/location/hooks/use-location-search";
import { findStates, stateName } from "@/features/location/lib/us-states";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { countryName } from "@/features/tournament/lib/country-name";
import {
  COUNTRY_CODE_PATTERN,
  DEFAULT_RADIUS_MI,
  MAX_RADIUS_MI,
  MIN_RADIUS_MI,
} from "@/features/tournament/lib/tournament-filters";
import type {
  TournamentStatus,
  TournamentVisibility,
} from "@/features/tournament/types/tournament";
import { formatPoint } from "@/lib/coordinates";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";
import { useGeolocation, type GeolocationStatus } from "@/lib/hooks/use-geolocation";
import { apiRequest } from "@/services/api-request";
import type { TeamListResult } from "@/types/competitor";

const STATUS_ORDER: TournamentStatus[] = ["ended", "active", "pending"];
const CLUB_RESULT_LIMIT = 10;
const RADIUS_STEP_MI = 10;

// A radius measures from exactly one origin. A searched place carries a label;
// the device's position has none, which is what tells the two apart in the URL.
interface SearchedPlace {
  label: string;
  point: string;
}

const GEOLOCATION_MESSAGES: Partial<Record<GeolocationStatus, string>> = {
  locating: "Finding your location…",
  denied: "Location access is off. Search for a place instead.",
  unavailable: "Your browser couldn't share a location. Search for a place instead.",
};

interface Country {
  code: string;
  tournament_count: number;
}

interface CountryListResult {
  data: Country[];
}

interface FilterSheetProps {
  visibility?: TournamentVisibility;
}

function FilterSheet({ visibility }: FilterSheetProps) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [countriesFailed, setCountriesFailed] = useState(false);
  const [countryQuery, setCountryQuery] = useState("");
  const [searched, setSearched] = useState<SearchedPlace | null>(null);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_MI);
  const geo = useGeolocation();
  const location = useLocationSearch();

  const clubField = useFilterSearch(async (term) => {
    const query = new URLSearchParams({ limit: String(CLUB_RESULT_LIMIT), q: term });
    const result = await apiRequest<TeamListResult>(`/clubs?${query}`);
    return result.data.map(({ name }) => ({ value: name, label: name }));
  });

  async function loadCountries() {
    const query = visibility ? `?visibility=${visibility}` : "";
    try {
      const result = await apiRequest<CountryListResult>(`/countries${query}`);
      // The column itself isn't constrained, and a malformed code would make
      // Intl.DisplayNames throw mid-render.
      setCountries(result.data.filter(({ code }) => COUNTRY_CODE_PATTERN.test(code)));
      setCountriesFailed(false);
    } catch {
      setCountriesFailed(true);
    }
  }

  const countryTerm = countryQuery.trim().toLowerCase();
  const shownCountries =
    countries && countryTerm
      ? countries
          .map(({ code }) => ({ value: code, label: countryName(code) }))
          .filter(({ label }) => label.toLowerCase().includes(countryTerm))
      : null;
  const stateField = useFilterSearch(async (term) =>
    findStates(term).map(({ code, name }) => ({ value: code, label: name })),
  );

  // Derived rather than mirrored, so the device's point needs no effect to
  // adopt it and the two sources cannot drift apart. Each handler clears the
  // other, which is what keeps them mutually exclusive.
  const anchor = searched ?? (geo.point ? { label: "my location", point: geo.point } : null);

  function requestMyLocation() {
    // Clearing waits for a device position to actually land, so a denial or
    // timeout leaves whatever place was already picked in place.
    geo.request(() => {
      setSearched(null);
      location.reset();
    });
  }

  function clearAnchor() {
    setSearched(null);
    location.reset();
    geo.reset();
  }

  function pickLocation(id: string) {
    const picked = location.pick(id);
    if (!picked) {
      return;
    }

    geo.reset();
    setSearched({
      // The locality reads better in a chip than the provider's full one-line
      // address, but a result with no locality has nothing else to show.
      label: picked.locality
        ? [picked.locality, picked.state_code].filter(Boolean).join(", ")
        : picked.label,
      point: formatPoint(picked.latitude, picked.longitude),
    });
  }

  // Keyed on geo.status alone, not anchor: a surviving picked place must not
  // swallow a denial or timeout explanation.
  const message = GEOLOCATION_MESSAGES[geo.status];

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setStatus(searchParams.get("status") ?? "");
          clubField.reset(searchParams.get("club") ?? "");
          setSelectedCountry(searchParams.get("country") ?? "");
          setCountryQuery("");
          void loadCountries();
          stateField.reset(searchParams.get("state") ?? "");

          // Adopt a point already in the URL so reopening the sheet neither
          // forgets the radius nor asks for permission again.
          const existing = searchParams.get("near");
          const existingLabel = searchParams.get("near_label");
          if (existing && existingLabel) {
            geo.reset();
            setSearched({ label: existingLabel, point: existing });
          } else if (existing) {
            setSearched(null);
            geo.adopt(existing);
          } else {
            clearAnchor();
          }
          setRadius(Number(searchParams.get("radius_mi")) || DEFAULT_RADIUS_MI);
        }
        setOpen(next);
      }}
      triggerLabel="Filter tournaments"
      description="Narrow the tournament list"
      submitLabel="Show Tournaments"
      onReset={() => {
        setStatus("");
        clubField.reset();
        setSelectedCountry("");
        setCountryQuery("");
        stateField.reset();
        clearAnchor();
        setRadius(DEFAULT_RADIUS_MI);
      }}
      onSubmit={() => {
        setFilters({
          status,
          club: clubField.submitValue(),
          country: selectedCountry || undefined,
          state: stateField.submitValue(),
          near: anchor?.point,
          // The radius means nothing without a point to measure from.
          radius_mi: anchor ? String(radius) : undefined,
          near_label: searched?.label,
          // Cleared explicitly: setFilters merges onto the current query, so a
          // bookmarked link from the gazetteer would keep it forever.
          place: undefined,
        });
        setOpen(false);
      }}
    >
      {/* Picking a suggestion empties its search box, so the picks show here until submitted. */}
      {(selectedCountry || clubField.value || stateField.value || anchor) && (
        <div className="flex flex-wrap gap-2">
          {anchor && (
            <Chip onDismiss={clearAnchor} dismissLabel={`Remove ${anchor.label}`}>
              {anchor.label}
            </Chip>
          )}
          {stateField.value && (
            <Chip
              onDismiss={() => stateField.reset()}
              dismissLabel={`Remove ${stateName(stateField.value)}`}
            >
              {stateName(stateField.value)}
            </Chip>
          )}
          {selectedCountry && (
            <Chip
              onDismiss={() => setSelectedCountry("")}
              dismissLabel={`Remove ${countryName(selectedCountry)}`}
            >
              {countryName(selectedCountry)}
            </Chip>
          )}
          {clubField.value && (
            <Chip onDismiss={() => clubField.reset()} dismissLabel={`Remove ${clubField.value}`}>
              {clubField.value}
            </Chip>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <LocationField
          query={location.query}
          suggestions={location.suggestions}
          failed={location.failed}
          loading={location.loading}
          selected={searched?.label ?? ""}
          onChange={location.change}
          onPick={pickLocation}
        />
        <Button
          // Inside the sheet's form, so it has to say it is not the submit.
          type="button"
          variant="text"
          className="self-start"
          disabled={geo.status === "locating"}
          onClick={requestMyLocation}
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
              onValueChange={([next]) => setRadius(next)}
            />
          </div>
        </div>
      </div>

      <FilterSearchField
        label="State"
        value={stateField.query}
        onChange={(event) => stateField.change(event.target.value)}
        suggestions={stateField.suggestions}
        failed={stateField.failed}
        loading={stateField.loading}
        selected={stateField.value}
        onPick={stateField.pick}
        maxLength={20}
        noun="states"
      />

      <FilterSearchField
        label="Country"
        value={countryQuery}
        onChange={(event) => setCountryQuery(event.target.value)}
        suggestions={shownCountries}
        failed={countriesFailed && countryTerm !== ""}
        loading={countryTerm !== "" && countries === null && !countriesFailed}
        selected={selectedCountry}
        onPick={(code) => {
          setSelectedCountry(code);
          setCountryQuery("");
        }}
        noun="countries"
      />

      <FilterSearchField
        label="Club"
        value={clubField.query}
        onChange={(event) => clubField.change(event.target.value)}
        suggestions={clubField.suggestions}
        failed={clubField.failed}
        loading={clubField.loading}
        selected={clubField.value}
        onPick={clubField.pick}
        onCommitText={clubField.commitText}
        maxLength={120}
        noun="clubs"
      />

      <ChipGroup label="Tournament Status" value={status} onValueChange={setStatus}>
        {STATUS_ORDER.map((value) => (
          <ChipGroupItem key={value} value={value} className="flex-1">
            {statusLabels[value]}
          </ChipGroupItem>
        ))}
      </ChipGroup>
    </FilterSheetDialog>
  );
}

export { FilterSheet };
