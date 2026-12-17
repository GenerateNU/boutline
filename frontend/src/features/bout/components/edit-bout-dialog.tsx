"use client";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { SelectField } from "@/components/primitives/select-field";
import { TextField } from "@/components/primitives/text-field";
import { poolStatusLabels } from "@/features/pool/lib/pool-status-labels";
import type { PoolBoard, PoolBout } from "@/features/pool/types/pool-board";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";

import { useEditBout } from "@/features/bout/hooks/use-edit-bout";

interface EditBoutDialogProps {
  bout: PoolBout;
  pool: PoolBoard;
  onOpenChange: (open: boolean) => void;
}

export function EditBoutDialog({ bout, pool, onOpenChange }: EditBoutDialogProps) {
  const { first, setFirst, second, setSecond, pending, timedOut, options, save } = useEditBout({ bout, pool, onOpenChange });

  return (
    <Modal open onOpenChange={(next) => !pending && onOpenChange(next)} title="Edit Bout Information">
      <form className="flex flex-col gap-5" onSubmit={save}>
        {/* The bout number and status are shown, not edited: the backend sets both. */}
        <TextField label="Bout Number" readOnly value={String(bout.slot)} />
        <SelectField label="Player 1" options={options} value={first} onValueChange={setFirst} />
        <SelectField label="Player 2" options={options} value={second} onValueChange={setSecond} />
        <TextField label="Status" readOnly value={poolStatusLabels[bout.status]} />
        {timedOut && (
          <p role="alert" className="text-sm text-red-dark">
            {REQUEST_TIMEOUT_MESSAGE}
          </p>
        )}
        <ModalFooter>
          <Button type="submit" disabled={pending || first === second}>
            {timedOut ? "Retry" : "Confirm edits"}
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
