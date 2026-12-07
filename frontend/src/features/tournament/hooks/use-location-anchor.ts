"use client";

import { useState } from "react";

import { useLocationSearch } from "@/features/location/hooks/use-location-search";
import { DEFAULT_RADIUS_MI } from "@/features/tournament/lib/tournament-filters";
import { formatPoint } from "@/lib/coordinates";
import { useGeolocation, type GeolocationStatus } from "@/lib/hooks/use-geolocation";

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

// Everything the filter sheet needs to pick, display, and submit a search
// origin — a searched place or the device's own position — and the radius
// measured from it.
function useLocationAnchor() {
  const [searched, setSearched] = useState<SearchedPlace | null>(null);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_MI);
  const geo = useGeolocation();
  const location = useLocationSearch();

  // Derived rather than mirrored, so the device's point needs no effect to
  // adopt it and the two sources cannot drift apart. Each handler clears the
  // other, which is what keeps them mutually exclusive.
  const anchor = searched ?? (geo.point ? { label: "my location", point: geo.point } : null);
  const message = GEOLOCATION_MESSAGES[geo.status];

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

  // Adopts a point already in the URL so reopening the sheet neither forgets
  // the radius nor asks for permission again.
  function adopt(searchParams: URLSearchParams) {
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

  return {
    location,
    anchor,
    searchedLabel: searched?.label ?? "",
    message,
    radius,
    setRadius,
    geoStatus: geo.status,
    requestMyLocation,
    clearAnchor,
    pickLocation,
    adopt,
  };
}

export { useLocationAnchor };
