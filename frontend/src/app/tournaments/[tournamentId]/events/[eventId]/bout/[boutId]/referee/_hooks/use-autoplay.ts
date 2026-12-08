import { useEffect, useRef, useState } from "react";

import { ScoringPhase } from "../_types/scoring-state";

const STEP_MS = 1200;
const FAVOURITE_ODDS = 0.6;

interface Clock {
  running: boolean;
  remainingMs: number;
  start: () => void;
  stop: () => void;
}

export interface AutoplayOptions {
  phase: ScoringPhase;
  // An action is saving; the next one waits for it.
  saving: boolean;
  error: string | null;
  competitorIds: [string, string];
  timed: boolean;
  clock: Clock;
  onStart: () => void;
  onTouch: (competitorId: string) => void;
  onEnd: () => void;
}

// Plays the bout out for a demo: start, touches until a side wins, end. One step per
// effect run, and the next only once the previous has saved.
export function useAutoplay(options: AutoplayOptions) {
  const { phase, saving, error, competitorIds, timed } = options;
  // A clock out of time can't restart, so touches go on without it.
  const clockPaused = !options.clock.running && options.clock.remainingMs > 0;
  const [first, second] = competitorIds;
  const kind = phase.kind;
  const [playing, setPlaying] = useState(false);
  // Counts steps taken: if a save finishes within one render, `saving` never changes, and this reruns the effect.
  const [steps, setSteps] = useState(0);
  const favourite = useRef(first);
  // An error already showing at Play doesn't stop it; a new one does.
  const errorAtPlay = useRef<string | null>(null);
  // The steps run from timers, so they read the latest callbacks rather than a render's.
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const active = playing && kind !== "over";

  useEffect(() => {
    if (error === null) {
      errorAtPlay.current = null;
    } else if (error !== errorAtPlay.current) {
      setPlaying(false);
    }
  }, [error]);

  useEffect(() => {
    if (!active || saving) {
      return;
    }
    const step = () => {
      const { clock, onStart, onTouch, onEnd } = latest.current;
      setSteps((count) => count + 1);
      switch (kind) {
        case "not-started":
          if (timed && !clock.running) {
            clock.start();
          }
          onStart();
          return;
        case "scoring": {
          // Each touch halts the clock, so a timed bout's clock restarts before the next.
          if (timed && !clock.running && clock.remainingMs > 0) {
            clock.start();
            return;
          }
          const other = favourite.current === first ? second : first;
          onTouch(Math.random() < FAVOURITE_ODDS ? favourite.current : other);
          return;
        }
        case "decided":
          clock.stop();
          onEnd();
          return;
      }
    };
    const restartingClock = kind === "scoring" && timed && clockPaused;
    const delay = kind === "not-started" || restartingClock ? 0 : STEP_MS;
    const timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [active, saving, steps, kind, first, second, timed, clockPaused]);

  function play() {
    favourite.current = Math.random() < 0.5 ? first : second;
    errorAtPlay.current = error;
    setPlaying(true);
  }

  return { active, play, stop: () => setPlaying(false) };
}
