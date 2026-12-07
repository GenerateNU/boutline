import { useState } from "react";
import FlagOutlined from "@mui/icons-material/FlagOutlined";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";

interface EndBoutButtonProps {
  // Why ending isn't allowed yet; null when it is.
  blocker: string | null;
  // Set when the bout is ending short of the winning score, which is asked first.
  earlyResult: string | null;
  onEnd: () => void;
}

export function EndBoutButton({ blocker, earlyResult, onEnd }: EndBoutButtonProps) {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Button
        variant={earlyResult ? "outline" : "filled"}
        disabled={blocker !== null}
        onClick={() => (earlyResult ? setAsking(true) : onEnd())}
        className="h-14 w-full touch-manipulation rounded-xl text-base"
      >
        <FlagOutlined />
        End bout
      </Button>
      {blocker && <p className="-mt-1 text-center text-xs text-neutral-secondary">{blocker}</p>}
      {earlyResult && (
        <Modal open={asking} onOpenChange={setAsking} title="End the bout?" description={earlyResult}>
          <ModalFooter>
            <Button type="button" variant="outline" onClick={() => setAsking(false)}>
              Keep fencing
            </Button>
            <Button
              type="button"
              onClick={() => {
                setAsking(false);
                onEnd();
              }}
            >
              End bout
            </Button>
          </ModalFooter>
        </Modal>
      )}
    </>
  );
}
