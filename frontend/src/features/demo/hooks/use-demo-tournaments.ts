"use client";

import { useCallback, useEffect, useState } from "react";

import { listDemoTournaments } from "@/features/demo/services/list-demo-tournaments";
import { DemoTournamentSummary } from "@/features/demo/types/demo";

const RECENT_LIMIT = 5;

interface Loaded {
  attempt: number;
  demos: DemoTournamentSummary[];
  failed: boolean;
}

export function useDemoTournaments(open: boolean) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open) {
      return;
    }
    const controller = new AbortController();
    async function load() {
      try {
        const { data } = await listDemoTournaments(RECENT_LIMIT, controller.signal);
        setLoaded({ attempt, demos: data, failed: false });
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({ attempt, demos: [], failed: true });
        }
      }
    }
    load();
    return () => controller.abort();
  }, [open, attempt]);

  const retry = useCallback(() => {
    setLoaded(null);
    setAttempt((current) => current + 1);
  }, []);

  return {
    demos: loaded?.demos ?? [],
    loading: loaded === null || loaded.attempt !== attempt,
    error: loaded?.failed ?? false,
    retry,
  };
}
