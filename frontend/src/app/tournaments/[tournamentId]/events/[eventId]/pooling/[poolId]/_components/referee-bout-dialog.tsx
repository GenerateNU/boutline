import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import SportsScoreOutlined from "@mui/icons-material/SportsScoreOutlined";
import TimerOutlined from "@mui/icons-material/TimerOutlined";

import { Button } from "@/components/primitives/button";
import { Modal } from "@/components/primitives/modal";

import type { PoolBoutDetail } from "../../_types/pool-bout-detail";

import { FinalScoreForm } from "./final-score-form";

interface RefereeBoutDialogProps {
  detail: PoolBoutDetail;
  refereePath: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface OptionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function OptionBody({ icon, title, description }: OptionProps) {
  return (
    <>
      <span className="text-blue [&_svg]:size-6">{icon}</span>
      <span className="flex flex-col gap-0.5 text-left">
        <span className="text-base font-semibold text-obsidian">{title}</span>
        <span className="text-sm text-neutral-secondary">{description}</span>
      </span>
    </>
  );
}

const OPTION_CLASS =
  "flex w-full cursor-pointer items-center gap-3 rounded-xl border border-outline p-4 outline-none transition-colors hover:bg-blue-lighter focus-visible:ring-2 focus-visible:ring-ring";

export function RefereeBoutDialog({ detail, refereePath, open, onOpenChange }: RefereeBoutDialogProps) {
  const router = useRouter();
  const [step, setStep] = useState<"choose" | "final-score">("choose");

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setStep("choose");
        }
      }}
      title={step === "choose" ? "Referee bout" : "Final score"}
      description={
        step === "choose"
          ? `${detail.sides[0].name} vs ${detail.sides[1].name}`
          : "For a bout that's already been fenced."
      }
    >
      {step === "choose" ? (
        <ul className="flex flex-col gap-2">
          <li>
            <Link href={`${refereePath}?clock=on`} className={OPTION_CLASS}>
              <OptionBody
                icon={<TimerOutlined />}
                title="Referee with the clock"
                description="Run the bout's time on this screen."
              />
            </Link>
          </li>
          <li>
            <Link href={`${refereePath}?clock=off`} className={OPTION_CLASS}>
              <OptionBody
                icon={<SportsScoreOutlined />}
                title="Referee without the clock"
                description="Keep time elsewhere and end the bout when it's over."
              />
            </Link>
          </li>
          <li>
            <Button
              variant={null}
              size={null}
              onClick={() => setStep("final-score")}
              className={`${OPTION_CLASS} justify-start whitespace-normal`}
            >
              <OptionBody
                icon={<EditNoteOutlined />}
                title="Enter the final score"
                description="The bout's been fenced; just record the result."
              />
            </Button>
          </li>
        </ul>
      ) : (
        <FinalScoreForm
          detail={detail}
          onBack={() => setStep("choose")}
          onSaved={() => {
            onOpenChange(false);
            setStep("choose");
            router.refresh();
          }}
        />
      )}
    </Modal>
  );
}
