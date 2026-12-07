"use client";

import { useState } from "react";

import { formatPoint } from "@/lib/coordinates";

type GeolocationStatus = "idle" | "locating" | "ready" | "denied" | "unavailable";

const TIMEOUT_MS = 10_000;

// Wraps the browser's geolocation permission prompt
function useGeolocation() {
  const [status, setStatus] = useState<GeolocationStatus>("idle");
  const [point, setPoint] = useState<string | null>(null);

  function request(onReady?: () => void) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unavailable");
      return;
    }

    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPoint(formatPoint(coords.latitude, coords.longitude));
        setStatus("ready");
        onReady?.();
      },
      (error) => {
        setPoint(null);
        setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { timeout: TIMEOUT_MS },
    );
  }

  // Adopts a point already in the URL
  function adopt(existing: string) {
    setPoint(existing);
    setStatus("ready");
  }

  function reset() {
    setPoint(null);
    setStatus("idle");
  }

  return { status, point, request, adopt, reset };
}

export { useGeolocation, type GeolocationStatus };
