"use client";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { TextField } from "@/components/primitives/text-field";
import { usePrivateTournamentForm } from "@/features/tournament/hooks/use-private-tournament-form";

interface PrivateTournamentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: React.RefObject<HTMLElement | null>;
}

function PrivateTournamentDialog({
  open,
  onOpenChange,
  returnFocusTo,
}: PrivateTournamentDialogProps) {
  const { code, setCode, error, pending, handleOpenChange, handleSubmit } = usePrivateTournamentForm(onOpenChange);

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Private tournament"
      description="Enter the code from your tournament organizer."
      // There's no Dialog.Trigger to return focus to, so Radix would drop it on <body>.
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        returnFocusTo.current?.focus();
      }}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          name="code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-label="Tournament code"
          placeholder="Tournament code"
          required
          minLength={6}
          autoComplete="off"
          aria-invalid={error !== null}
          supportingText={error}
        />
        <ModalFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            Submit
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

export { PrivateTournamentDialog };
