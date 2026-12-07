"use client";

import { useRef, useState } from "react";

import { formatPoint } from "@/lib/coordinates";

type GeolocationStatus = "idle" | "locating" | "ready" | "denied" | "unavailable";

const TIMEOUT_MS = 10_000;

// Wraps the browser's geolocation permission prompt
function useGeolocation() {
  const [status, setStatus] = useState<GeolocationStatus>("idle");
  const [point, setPoint] = useState<string | null>(null);
  // Bumped on every request, reset() and adopt(), so a callback from a
  // superseded request can't overwrite state set after it started.
  const latestRequestId = useRef(0);

  function request(onReady?: () => void) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unavailable");
      return;
    }

    const requestId = ++latestRequestId.current;
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (requestId !== latestRequestId.current) {
          return;
        }
        setPoint(formatPoint(coords.latitude, coords.longitude));
        setStatus("ready");
        onReady?.();
      },
      (error) => {
        if (requestId !== latestRequestId.current) {
          return;
        }
        setPoint(null);
        setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { timeout: TIMEOUT_MS },
    );
  }

  // Adopts a point already in the URL
  function adopt(existing: string) {
    latestRequestId.current++;
    setPoint(existing);
    setStatus("ready");
  }

  function reset() {
    latestRequestId.current++;
    setPoint(null);
    setStatus("idle");
  }

  return { status, point, request, adopt, reset };
}

export { useGeolocation, type GeolocationStatus };
