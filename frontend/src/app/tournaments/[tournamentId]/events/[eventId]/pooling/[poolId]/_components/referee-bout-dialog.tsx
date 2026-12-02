import { useState } from "react";
import { useRouter } from "next/navigation";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import SportsScoreOutlined from "@mui/icons-material/SportsScoreOutlined";
import TimerOutlined from "@mui/icons-material/TimerOutlined";

import { Modal } from "@/components/primitives/modal";
import type { RefereeMode } from "@/types/bout";
import { errorMessage } from "@/utils/error-message";

import { chooseRefereeMode } from "../_services/referee-mode";
import type { PoolBoutDetail } from "@/features/pool/types/pool-bout-detail";

import { FinalScoreForm } from "./final-score-form";
import { RefereeModeOption } from "./referee-mode-option";

export type DialogStep = "choose" | "final-score";

interface RefereeBoutDialogProps {
  detail: PoolBoutDetail;
  refereePath: string;
  step: DialogStep | null;
  onStepChange: (step: DialogStep | null) => void;
}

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

// The choice is made once and saved on the bout, so each option asks for a second tap.
export function RefereeBoutDialog({ detail, refereePath, step, onStepChange }: RefereeBoutDialogProps) {
  const router = useRouter();
  const [armed, setArmed] = useState<RefereeMode | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setArmed(null);
    setError(null);
    onStepChange(null);
  }

  async function confirm(mode: RefereeMode) {
    setSaving(true);
    setError(null);
    try {
      await chooseRefereeMode(detail.id, detail.status, mode);
      if (mode === "result") {
        setSaving(false);
        setArmed(null);
        onStepChange("final-score");
      } else {
        router.push(refereePath);
      }
    } catch (caught) {
      setError(errorMessage(caught));
      setArmed(null);
      setSaving(false);
    }
  }

  return (
    <Modal
      open={step !== null}
      onOpenChange={(open) => !open && close()}
      title={step === "final-score" ? "Final score" : "Referee bout"}
      description={
        step === "final-score"
          ? "For a bout that's already been fenced."
          : `${detail.sides[0].name} vs ${detail.sides[1].name}`
      }
    >
      {step === "final-score" ? (
        <FinalScoreForm
          detail={detail}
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
                <RefereeModeOption
                  icon={icon}
                  title={title}
                  description={description}
                  armed={armed === mode}
                  disabled={saving}
                  onTap={() => (armed === mode ? confirm(mode) : setArmed(mode))}
                />
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
