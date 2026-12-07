import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/primitives/button";
import { errorMessage } from "@/utils/error-message";

import { getBout } from "../_services/referee-mode";
import type { PoolBoutDetail } from "@/features/pool/types/pool-bout-detail";

import { DialogStep, RefereeBoutDialog } from "./referee-bout-dialog";

interface RefereeBoutButtonProps {
  detail: PoolBoutDetail;
  refereePath: string;
  label: string;
}

// The referee mode is read fresh on each tap, so a bout whose referee already chose
// goes straight to that choice instead of asking again.
export function RefereeBoutButton({ detail, refereePath, label }: RefereeBoutButtonProps) {
  const router = useRouter();
  const [step, setStep] = useState<DialogStep | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setChecking(true);
    setError(null);
    try {
      const { referee_mode: mode } = await getBout(detail.id);
      if (mode === "timed" || mode === "untimed") {
        router.push(refereePath);
        return;
      }
      setStep(mode === "result" ? "final-score" : "choose");
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setChecking(false);
  }

  return (
    <>
      <Button size="sm" disabled={checking} onClick={open}>
        {label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <RefereeBoutDialog detail={detail} refereePath={refereePath} step={step} onStepChange={setStep} />
    </>
  );
}
