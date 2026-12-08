"use client";

import { useCallback, useEffect, useState } from "react";

import { getDemoTournament } from "@/features/demo/services/get-demo-tournament";
import { DemoTournamentState } from "@/features/demo/types/demo";

export type DemoTournamentStatus = "idle" | "loading" | "ready" | "absent" | "error";

interface Loaded {
  key: string;
  state: DemoTournamentState | null;
  failed: boolean;
}

export function useDemoTournament(tournamentId: string | null, open: boolean) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const active = open && tournamentId !== null;
  const key = `${tournamentId}:${attempt}`;
  const [wasActive, setWasActive] = useState(active);
  // Reopening refetches from loading, not last open's state.
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) {
      setLoaded(null);
    }
  }

  useEffect(() => {
    if (!active) {
      return;
    }
    const controller = new AbortController();
    async function load() {
      try {
        const state = await getDemoTournament(tournamentId as string, controller.signal);
        setLoaded({ key, state, failed: false });
      } catch {
        // An aborted request is a stale one; its result must not land.
        if (!controller.signal.aborted) {
          setLoaded({ key, state: null, failed: true });
        }
      }
    }
    load();
    return () => controller.abort();
  }, [active, tournamentId, key]);

  const retry = useCallback(() => {
    setLoaded(null);
    setAttempt((current) => current + 1);
  }, []);

  let status: DemoTournamentStatus = "loading";
  if (!active) {
    status = "idle";
  } else if (loaded?.key === key) {
    status = loaded.failed ? "error" : loaded.state ? "ready" : "absent";
  }

  return { state: status === "ready" ? (loaded?.state ?? null) : null, status, retry };
}
