"use client";

import { Button } from "@/components/primitives/button";
import { Sheet } from "@/components/primitives/sheet";
import { TextField } from "@/components/primitives/text-field";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";

import { EMD_FORM_FIELDS } from "@/features/competitor/constants";
import { useAddPool } from "@/features/pool/hooks/use-add-pool";
import { PoolFencerField } from "./pool-fencer-field";

interface AddPoolSheetProps {
  tournamentId: string;
  eventId: string;
  poolStageId: string | null;
  maxFencers: number;
  nextNumber: number;
  excludedIds: string[];
  disabled?: boolean;
}

function AddPoolSheet({
  tournamentId,
  eventId,
  poolStageId,
  maxFencers,
  nextNumber,
  excludedIds,
  disabled,
}: AddPoolSheetProps) {
  const {
    open,
    number,
    setNumber,
    strip,
    setStrip,
    fencers,
    setFencers,
    pending,
    timedOut,
    valid,
    handleOpenChange,
    handleSubmit,
  } = useAddPool({ eventId, poolStageId, maxFencers, nextNumber });

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !pending && handleOpenChange(next)}
      title="Add Pools"
      description="Set the pool number, strip and fencers."
      trigger={
        <Button size="sm" disabled={disabled} fromDisabled>
          Add Pools
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className={EMD_FORM_FIELDS}>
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
        <PoolFencerField
          fencers={fencers}
          onChange={setFencers}
          tournamentId={tournamentId}
          eventId={eventId}
          excludedIds={excludedIds}
        />
        {timedOut && (
          <p role="alert" className="text-sm text-red-dark">
            {REQUEST_TIMEOUT_MESSAGE}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={!valid || pending}>
          {timedOut ? "Retry" : "Add Pool"}
        </Button>
      </form>
    </Sheet>
  );
}

export { AddPoolSheet };
