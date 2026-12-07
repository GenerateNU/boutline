"use client";

import { useState } from "react";

import { useLocationSearch } from "@/features/location/hooks/use-location-search";
import { DEFAULT_RADIUS_MI, parseTournamentFilters } from "@/features/tournament/lib/tournament-filters";
import { formatPoint } from "@/lib/coordinates";
import { useGeolocation, type GeolocationStatus } from "@/lib/hooks/use-geolocation";

interface SearchedPlace {
  label: string;
  point: string;
}

const GEOLOCATION_MESSAGES: Partial<Record<GeolocationStatus, string>> = {
  locating: "Finding your location…",
  denied: "Location access is off. Search for a place instead.",
  unavailable: "Your browser couldn't share a location. Search for a place instead.",
};

function useLocationAnchor() {
  const [searched, setSearched] = useState<SearchedPlace | null>(null);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_MI);
  const geo = useGeolocation();
  const location = useLocationSearch();

  const anchor = searched ?? (geo.point ? { label: "my location", point: geo.point } : null);
  const message = GEOLOCATION_MESSAGES[geo.status];

  function requestMyLocation() {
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
      label: picked.locality
        ? [picked.locality, picked.state_code].filter(Boolean).join(", ")
        : picked.label,
      point: formatPoint(picked.latitude, picked.longitude),
    });
  }

  // Adopts a point already in the URL, through the same parser the tournament
  // list applies, so the sheet can't show a radius or point the list rejected.
  function adopt(searchParams: URLSearchParams) {
    const { near, radiusMi, nearLabel } = parseTournamentFilters(Object.fromEntries(searchParams));
    if (near && nearLabel) {
      geo.reset();
      setSearched({ label: nearLabel, point: near });
    } else if (near) {
      setSearched(null);
      geo.adopt(near);
    } else {
      clearAnchor();
    }
    setRadius(radiusMi ?? DEFAULT_RADIUS_MI);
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
