"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import SportsScoreOutlined from "@mui/icons-material/SportsScoreOutlined";
import TimerOutlined from "@mui/icons-material/TimerOutlined";

import { Button } from "@/components/primitives/button";
import { ConfirmSleeve } from "@/components/primitives/confirm-sleeve";
import { Modal } from "@/components/primitives/modal";
import type { RefereeMode } from "@/features/bout/types/bout";
import { errorMessage } from "@/lib/error-message";

import { getBout } from "@/features/bout/services/get-bout";
import { chooseRefereeMode } from "@/features/referee-mode/services/referee-bout";
import type { RefereedBout } from "@/features/referee-mode/types/refereed-bout";

import { FinalScoreForm } from "./final-score-form";

const OPTIONS: { mode: RefereeMode; icon: React.ReactNode; title: string; description: string }[] = [
  {
    mode: "timed",
    icon: <TimerOutlined />,
    title: "Referee with the clock",
    description: "Run the bout's time on this screen.",
  },
  {
    mode: "untimed",
    icon: <SportsScoreOutlined />,
    title: "Referee without the clock",
    description: "Keep time elsewhere and end the bout when it's over.",
  },
  {
    mode: "result",
    icon: <EditNoteOutlined />,
    title: "Enter the final score",
    description: "The bout's been fenced; just record the result.",
  },
];

interface RefereeBoutButtonProps {
  bout: RefereedBout;
  refereePath: string;
}

// The referee mode is read fresh on each tap, so a bout whose referee already chose goes
// straight to that choice. The choice is saved once, so each option asks for a second tap.
export function RefereeBoutButton({ bout, refereePath }: RefereeBoutButtonProps) {
  const router = useRouter();
  const [step, setStep] = useState<"choose" | "final-score" | null>(null);
  const [armed, setArmed] = useState<RefereeMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const errorAlert = error && (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  );

  return (
    <>
      <Button size="sm" disabled={busy} onClick={open}>
        {bout.status === "active" ? "Continue Match" : "Start Match"}
      </Button>
      {step === null && errorAlert}
      <Modal
        open={step !== null}
        onOpenChange={(isOpen) => !isOpen && close()}
        title={step === "final-score" ? "Final score" : "Referee bout"}
        description={
          step === "final-score"
            ? "For a bout that's already been fenced."
            : `${bout.sides[0].name} vs ${bout.sides[1].name}`
        }
      >
        {step === "final-score" ? (
          <FinalScoreForm
            bout={bout}
            onCancel={close}
            onSaved={() => {
              close();
              router.refresh();
            }}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <ul className="flex flex-col gap-2">
              {OPTIONS.map(({ mode, icon, title, description }) => (
                <li key={mode}>
                  <Button
                    variant={null}
                    size={null}
                    disabled={busy}
                    onClick={() => (armed === mode ? choose(mode) : setArmed(mode))}
                    className="relative flex w-full touch-manipulation items-center justify-start gap-3 overflow-hidden rounded-xl border border-outline p-4 text-left whitespace-normal transition-colors hover:bg-blue-lighter focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <span className="text-blue [&_svg]:size-6">{icon}</span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-base font-semibold text-obsidian">{title}</span>
                      <span aria-hidden={armed === mode} className="text-sm text-neutral-secondary">
                        {description}
                      </span>
                    </span>
                    <ConfirmSleeve armed={armed === mode} title="Tap again to confirm" detail="This can't be changed." />
                  </Button>
                </li>
              ))}
            </ul>
            {errorAlert}
          </div>
        )}
      </Modal>
    </>
  );
}
