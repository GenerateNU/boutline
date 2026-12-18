import { useRouter } from "next/navigation";
import { useState } from "react";

import { RefereeMode } from "@/features/bout/types/bout";
import { errorMessage } from "@/lib/error-message";

import { getBout } from "@/features/bout/services/get-bout";
import { chooseRefereeMode } from "@/features/referee-mode/services/referee-bout";
import { RefereedBout } from "@/features/referee-mode/types/refereed-bout";

export function useRefereeBoutFlow(bout: RefereedBout, refereePath: string) {
  const router = useRouter();
  const [step, setStep] = useState<"choose" | "final-score" | null>(null);
  // The choice is saved once, so each option asks for a second tap.
  const [armed, setArmed] = useState<RefereeMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Read fresh on each tap, so a bout whose referee already chose goes straight to that choice.
  async function open() {
    setBusy(true);
    setError(null);
    try {
      const { referee_mode: mode } = await getBout(bout.id);
      if (mode === "timed" || mode === "untimed") {
        router.push(refereePath);
        return;
      }
      setStep(mode === "result" ? "final-score" : "choose");
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
  }

  async function choose(mode: RefereeMode) {
    setBusy(true);
    setError(null);
    try {
      await chooseRefereeMode(bout.id, bout.status, mode);
      if (mode !== "result") {
        router.push(refereePath);
        return;
      }
      setStep("final-score");
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setArmed(null);
    setBusy(false);
  }

  function close() {
    setStep(null);
    setArmed(null);
    setError(null);
  }

  return { step, armed, setArmed, busy, error, open, choose, close };
}
