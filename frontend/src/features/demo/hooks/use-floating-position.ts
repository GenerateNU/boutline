"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_POSITION, FloatingPosition, parsePosition } from "@/lib/demo/floating-position";

const STORAGE_KEY = "demo-button-position-v1";

const listeners = new Set<() => void>();
let memoryValue: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? memoryValue;
  } catch {
    return memoryValue;
  }
}

function writeRaw(raw: string | null) {
  memoryValue = raw;
  try {
    if (raw === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, raw);
    }
  } catch {
    // Storage blocked: the in-memory value keeps this session working.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function parseRaw(raw: string | null): FloatingPosition {
  if (raw === null) {
    return DEFAULT_POSITION;
  }
  try {
    return parsePosition(JSON.parse(raw));
  } catch {
    return DEFAULT_POSITION;
  }
}

export function useFloatingPosition() {
  // Snapshot is the raw string so it stays referentially stable between reads.
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const position = useMemo(() => parseRaw(raw), [raw]);
  const setPosition = useCallback((next: FloatingPosition) => {
    writeRaw(JSON.stringify(next));
  }, []);
  const resetPosition = useCallback(() => {
    writeRaw(null);
  }, []);
  return { position, setPosition, resetPosition };
}
