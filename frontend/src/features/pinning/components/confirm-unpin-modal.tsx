"use client";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { PendingUnpin } from "@/features/pinning/types/pending-unpin";

interface ConfirmUnpinModalProps {
  pending: PendingUnpin | null;
  onClose: () => void;
}

function ConfirmUnpinModal({ pending, onClose }: ConfirmUnpinModalProps) {
  function confirm() {
    pending?.unpin();
    onClose();
  }

  return (
    <Modal
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={`Unpin ${pending?.name ?? ""}?`}
      description="It will leave your pins. You can pin it again from its list."
    >
      <ModalFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={confirm}>
          Unpin
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export { ConfirmUnpinModal };
export type { PendingUnpin };
