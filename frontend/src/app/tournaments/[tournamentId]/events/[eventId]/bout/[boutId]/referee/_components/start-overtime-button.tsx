import { useState } from "react";
import TimerOutlined from "@mui/icons-material/TimerOutlined";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";

interface StartOvertimeButtonProps {
  // Why overtime can't start yet; null when it can.
  blocker: string | null;
  // The tied score the bout goes to overtime at.
  score: number;
  pending: boolean;
  onStart: () => void;
}

export function StartOvertimeButton({ blocker, score, pending, onStart }: StartOvertimeButtonProps) {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        disabled={blocker !== null || pending}
        onClick={() => setAsking(true)}
        className="h-14 w-full touch-manipulation rounded-xl text-base"
      >
        <TimerOutlined />
        Start overtime
      </Button>
      {blocker && <p className="-mt-1 text-center text-xs text-neutral-secondary">{blocker}</p>}
      <Modal
        open={asking}
        onOpenChange={setAsking}
        title="Start overtime?"
        description={`Tied ${score} - ${score}. Advantage is drawn at random, and overtime can't be undone.`}
      >
        <ModalFooter>
          <Button type="button" variant="outline" onClick={() => setAsking(false)}>
            Keep fencing
          </Button>
          <Button
            type="button"
            onClick={() => {
              setAsking(false);
              onStart();
            }}
          >
            Start overtime
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
