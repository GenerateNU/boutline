import { useState } from "react";
import FlagOutlined from "@mui/icons-material/FlagOutlined";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";

import { ActionButton } from "./action-button";

interface EndBoutButtonProps {
  blocker: string | null;
  // Who wins if the bout ends now, shown in the confirmation.
  result: string;
  // Filled once a side has reached the winning score; outline while ending short of it.
  decided: boolean;
  onEnd: () => void;
}

export function EndBoutButton({ blocker, result, decided, onEnd }: EndBoutButtonProps) {
  const [asking, setAsking] = useState(false);

  return (
    <>
      <ActionButton variant={decided ? "filled" : "outline"} blocker={blocker} onClick={() => setAsking(true)}>
        <FlagOutlined />
        End bout
      </ActionButton>
      <Modal
        open={asking}
        onOpenChange={setAsking}
        title="End bout?"
        description={`${result} Ending can't be undone.`}
      >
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
    </>
  );
}
