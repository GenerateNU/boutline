import { useEffect, useState } from "react";

const TICK_MS = 100;

interface ClockState {
  bankedMs: number;
  startedAt: number | null;
}

// Elapsed rather than remaining, so the limit can arrive after the bout loads.
function elapsedAt({ bankedMs, startedAt }: ClockState, now: number) {
  return startedAt === null ? bankedMs : bankedMs + Math.max(0, now - startedAt);
}

// Time is derived from wall-clock timestamps, so a throttled background tab doesn't
// drift the clock; the interval only drives re-renders.
export function useBoutClock(limitSeconds: number) {
  const limitMs = limitSeconds * 1000;
  const [clock, setClock] = useState<ClockState>({ bankedMs: 0, startedAt: null });
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (clock.startedAt === null) {
      return;
    }
    const id = setInterval(() => {
      const tick = Date.now();
      if (elapsedAt(clock, tick) >= limitMs) {
        setClock({ bankedMs: limitMs, startedAt: null });
      }
      setNow(tick);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [clock, limitMs]);

  return {
    remainingMs: Math.max(0, limitMs - elapsedAt(clock, now)),
    running: clock.startedAt !== null,
    start: () => {
      if (clock.startedAt === null && clock.bankedMs < limitMs) {
        const tick = Date.now();
        setNow(tick);
        setClock({ bankedMs: clock.bankedMs, startedAt: tick });
      }
    },
    stop: () => {
      if (clock.startedAt !== null) {
        setClock({ bankedMs: Math.min(limitMs, elapsedAt(clock, Date.now())), startedAt: null });
      }
    },
  };
}
