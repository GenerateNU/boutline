"use client";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { TextField } from "@/components/primitives/text-field";
import { poolStatusLabels } from "@/features/pool/lib/pool-status-labels";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";

import { EMD_FORM_FIELDS } from "@/features/competitor/constants";
import { useEditPool } from "@/features/pool/hooks/use-edit-pool";
import { PoolFencerField } from "./pool-fencer-field";

interface EditPoolDialogProps {
  pool: PoolBoard;
  onOpenChange: (open: boolean) => void;
  tournamentId: string;
  eventId: string;
  maxFencers: number;
  excludedIds: string[];
}

// Mounted only while a pool is being edited, so the fields start from that pool.
function EditPoolDialog({ pool, onOpenChange, tournamentId, eventId, maxFencers, excludedIds }: EditPoolDialogProps) {
  const { number, setNumber, strip, setStrip, fencers, setFencers, pending, timedOut, valid, handleSubmit } = useEditPool({
    pool,
    onOpenChange,
    maxFencers,
  });

  return (
    <Modal open onOpenChange={(next) => !pending && onOpenChange(next)} title="Edit Pool Info">
      <form onSubmit={handleSubmit} className={EMD_FORM_FIELDS}>
        <PoolFencerField
          fencers={fencers}
          onChange={setFencers}
          tournamentId={tournamentId}
          eventId={eventId}
          excludedIds={excludedIds}
        />
        <TextField
          label="Number"
          type="number"
          min={1}
          value={number}
          onChange={(event) => setNumber(event.target.value)}
        />
        <TextField
          label="Strip"
          placeholder="ex. 1, 2, 3, 4"
          value={strip}
          onChange={(event) => setStrip(event.target.value)}
        />
        <TextField label="Status" readOnly value={poolStatusLabels[pool.status]} className="[&_input]:text-neutral-secondary" />
        {timedOut && (
          <p role="alert" className="text-sm text-red-dark">
            {REQUEST_TIMEOUT_MESSAGE}
          </p>
        )}
        <ModalFooter>
          <Button type="submit" disabled={!valid || pending}>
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

export { EditPoolDialog };
