import { useState } from "react";
import TimerOutlined from "@mui/icons-material/TimerOutlined";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";

import { ActionButton } from "./action-button";

interface StartOvertimeButtonProps {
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
      <ActionButton variant="outline" blocker={blocker} disabled={pending} onClick={() => setAsking(true)}>
        <TimerOutlined />
        Start overtime
      </ActionButton>
      <Modal
        open={asking}
        onOpenChange={setAsking}
        title="Start overtime?"
        description={`Tied\u00A0${score}\u00A0-\u00A0${score}. Advantage is drawn at random, and overtime can't be undone.`}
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
