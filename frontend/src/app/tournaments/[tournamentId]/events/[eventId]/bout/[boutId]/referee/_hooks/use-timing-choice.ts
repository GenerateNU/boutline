import { useEffect, useState } from "react";

import { Bout } from "@/types/bout";

import { saveBoutTiming } from "../_services/scoring-api";
import { ClockMode } from "../_types/clock-mode";

// Saves the referee's choice from the bout card onto the bout, so a reload or another
// phone opens it the same way. It waits for the bout to be active: an upcoming bout may
// have no referee yet, and starting it claims one.
export function useTimingChoice(bout: Bout | null, clockMode: ClockMode | null, setBout: (bout: Bout) => void) {
  const [failed, setFailed] = useState(false);
  const boutId = bout?.id;
  const status = bout?.status;
  const stored = bout?.timed;

  useEffect(() => {
    if (!boutId || !clockMode || status !== "active") {
      return;
    }
    const timed = clockMode === "on";
    if (stored === timed) {
      return;
    }
    saveBoutTiming(boutId, timed).then(
      (saved) => {
        setFailed(false);
        setBout(saved);
      },
      () => setFailed(true),
    );
  }, [boutId, clockMode, status, stored, setBout]);

  return failed;
}
