import { useCallback, useEffect, useState } from "react";

import { saveBoutClock } from "../_services/scoring-api";

const TICK_MS = 100;
const SAVE_EVERY_MS = 5_000;

interface ClockState {
  bankedMs: number;
  startedAt: number | null;
}

function elapsedAt({ bankedMs, startedAt }: ClockState, now: number) {
  return startedAt === null ? bankedMs : bankedMs + Math.max(0, now - startedAt);
}

// Time is derived from wall-clock timestamps, so a throttled background tab doesn't
// drift the clock; the intervals only drive re-renders and periodic saves. Until the
// referee runs the clock here, it shows what the server saved, which arrives after the
// first render.
export function useBoutClock(boutId: string, limitSeconds: number, savedElapsedMs: number) {
  const limitMs = limitSeconds * 1000;
  const [local, setLocal] = useState<ClockState | null>(null);
  const [now, setNow] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const clock = local ?? { bankedMs: Math.min(limitMs, savedElapsedMs), startedAt: null };

  // Saves are fire-and-forget: the server keeps the largest time it has seen, so an
  // out-of-order save can't wind it back, and the next save retries a failed one.
  const save = useCallback(
    (elapsedMs: number) => {
      saveBoutClock(boutId, elapsedMs).then(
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
        setLocal({ bankedMs: limitMs, startedAt: null });
        save(limitMs);
      }
      setNow(tick);
    }, TICK_MS);
    const saveId = setInterval(() => save(Math.min(limitMs, elapsedAt(running, Date.now()))), SAVE_EVERY_MS);
    return () => {
      clearInterval(tickId);
      clearInterval(saveId);
    };
  }, [bankedMs, startedAt, limitMs, save]);

  return {
    remainingMs: Math.max(0, limitMs - elapsedAt(clock, now)),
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
  };
}
