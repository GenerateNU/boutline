"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { fencerName } from "@/features/pool/lib/fencer-name";
import { fencersByPosition } from "@/features/pool/lib/fencers-by-position";
import { stripBody, stripNumber } from "@/features/pool/lib/pool-strip";
import { isValidPool } from "@/features/pool/lib/pool-limits";
import { poolStatusLabels } from "@/features/pool/lib/pool-status-labels";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { EMD_FORM_FIELDS } from "@/features/competitor/constants";
import { updatePool } from "../_services/update-pool";
import type { PickedFencer } from "../_types/picked-fencer";
import { PoolFencerField } from "./pool-fencer-field";

function poolFencers(pool: PoolBoard): PickedFencer[] {
  return fencersByPosition(pool).map((fencer) => ({ id: fencer.competitor_id, name: fencerName(fencer) }));
}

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
  const router = useRouter();
  const { toast } = useToast();
  const [number, setNumber] = useState(String(pool.number));
  const [strip, setStrip] = useState(stripNumber(pool.strip));
  const [fencers, setFencers] = useState(() => poolFencers(pool));
  const [pending, startTransition] = useTransition();
  const [timedOut, setTimedOut] = useState(false);

  const poolNumber = Number(number);
  const valid = isValidPool(poolNumber, fencers.length, maxFencers);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ids = fencers.map(({ id }) => id);
    const changed = ids.join() !== poolFencers(pool).map(({ id }) => id).join();
    setTimedOut(false);
    startTransition(async () => {
      try {
        await updatePool(pool.id, { number: poolNumber, strip: stripBody(strip) ?? "", ...(changed && { fencers: ids }) });
        toast({ description: "Pool updated" });
        router.refresh();
        onOpenChange(false);
      } catch (err) {
        if (err instanceof RequestTimeoutError) {
          setTimedOut(true);
        } else {
          toast({ description: errorMessage(err) });
        }
      }
    });
  }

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
