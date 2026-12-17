import { useCallback, useEffect, useRef, useState } from "react";

import { Bout } from "@/features/bout/types/bout";

import { saveBoutClock } from "@/features/scoring/services/scoring-api";

const TICK_MS = 100;
const SAVE_EVERY_MS = 5_000;
const OVERTIME_SECONDS = 60;
// A bout without a limit gets the server's default: 540 s for a DE bout, 180 s for any other (§15).
const DEFAULT_TIME_LIMIT_SECONDS = 180;
const DE_DEFAULT_TIME_LIMIT_SECONDS = 540;

interface ClockState {
  bankedMs: number;
  startedAt: number | null;
}

interface LocalClock extends ClockState {
  period: string | null;
}

function elapsedAt({ bankedMs, startedAt }: ClockState, now: number) {
  return startedAt === null ? bankedMs : bankedMs + Math.max(0, now - startedAt);
}

// Time is derived from wall-clock timestamps, so a throttled background tab doesn't
// drift the clock; the intervals only drive re-renders and periodic saves. Until the
// referee runs the clock here, it shows what the server saved, which arrives after the
// first render. The local clock belongs to one period (the bout's overtime start, or
// null before it); when the period changes it is dropped for the server's saved time.
export function useBoutClock(boutId: string, bout: Bout | undefined) {
  const period = bout?.overtime_started_at ?? null;
  const defaultSeconds = bout?.direct_elimination_id ? DE_DEFAULT_TIME_LIMIT_SECONDS : DEFAULT_TIME_LIMIT_SECONDS;
  const limitMs = (period ? OVERTIME_SECONDS : (bout?.time_limit_seconds ?? defaultSeconds)) * 1000;
  const savedElapsedMs = bout?.clock_elapsed_ms ?? 0;
  const [stored, setStored] = useState<LocalClock | null>(null);
  const local = stored?.period === period ? stored : null;
  const setLocal = (next: ClockState) => setStored({ ...next, period });
  const [now, setNow] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const lastRecordedAt = useRef(0);
  const clock: ClockState = local ?? { bankedMs: Math.min(limitMs, savedElapsedMs), startedAt: null };

  // Saves are fire-and-forget: the server keeps the reading with the latest
  // recorded_at, so an out-of-order save can't overwrite a newer one, and the next save
  // retries a failed one. recorded_at must strictly increase, or a wind-back in the
  // same millisecond as a periodic save would be dropped as stale.
  const save = useCallback(
    (elapsedMs: number) => {
      const recordedAt = Math.max(Date.now(), lastRecordedAt.current + 1);
      lastRecordedAt.current = recordedAt;
      saveBoutClock(boutId, elapsedMs, recordedAt).then(
        () => setSaveFailed(false),
        () => setSaveFailed(true),
      );
    },
    [boutId],
  );

  const { bankedMs, startedAt } = clock;
  useEffect(() => {
    if (startedAt === null) {
      return;
    }
    const running = { bankedMs, startedAt };
    const tickId = setInterval(() => {
      const tick = Date.now();
      if (elapsedAt(running, tick) >= limitMs) {
        setStored({ bankedMs: limitMs, startedAt: null, period });
        save(limitMs);
      }
      setNow(tick);
    }, TICK_MS);
    const saveId = setInterval(() => save(Math.min(limitMs, elapsedAt(running, Date.now()))), SAVE_EVERY_MS);
    return () => {
      clearInterval(tickId);
      clearInterval(saveId);
    };
  }, [bankedMs, startedAt, limitMs, period, save]);

  // A running clock keeps running from the new time, unless the new time is up.
  function setRemaining(remainingMs: number) {
    const elapsedMs = Math.min(limitMs, Math.max(0, limitMs - remainingMs));
    const tick = Date.now();
    setNow(tick);
    setLocal({ bankedMs: elapsedMs, startedAt: startedAt === null || elapsedMs >= limitMs ? null : tick });
    save(elapsedMs);
  }

  const remainingMs = Math.max(0, limitMs - elapsedAt(clock, now));

  return {
    remainingMs,
    limitMs,
    running: startedAt !== null,
    saveFailed,
    start: () => {
      if (startedAt === null && bankedMs < limitMs) {
        const tick = Date.now();
        setNow(tick);
        setLocal({ bankedMs, startedAt: tick });
      }
    },
    stop: () => {
      if (startedAt !== null) {
        const elapsedMs = Math.min(limitMs, elapsedAt(clock, Date.now()));
        setLocal({ bankedMs: elapsedMs, startedAt: null });
        save(elapsedMs);
      }
    },
    setRemaining,
    // Reads the time fresh, so a tap mid-tick adjusts what's on the clock now.
    addRemaining: (deltaMs: number) => setRemaining(limitMs - elapsedAt(clock, Date.now()) + deltaMs),
  };
}
