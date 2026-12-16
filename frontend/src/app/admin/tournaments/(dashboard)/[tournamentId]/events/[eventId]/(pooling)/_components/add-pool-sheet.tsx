"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Sheet } from "@/components/primitives/sheet";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { listEventCompetitors } from "@/services/competitor/list-event-competitors";
import { isValidPool } from "@/lib/pool/pool-limits";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { EMD_FORM_FIELDS } from "@/features/competitor/components/emd-form-fields";
import { createPool } from "@/services/pool/create-pool";
import type { PickedFencer } from "../_types/picked-fencer";
import { PoolFencerField } from "./pool-fencer-field";

const DEMO_POOL_SIZE = 6;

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
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [number, setNumber] = useState(String(nextNumber));
  const [strip, setStrip] = useState("");
  const [fencers, setFencers] = useState<PickedFencer[]>([]);
  const [pending, startTransition] = useTransition();
  const [timedOut, setTimedOut] = useState(false);

  const poolNumber = Number(number);
  const valid = isValidPool(poolNumber, fencers.length, maxFencers);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setNumber(String(nextNumber));
      setStrip("");
      setFencers([]);
      setTimedOut(false);
    }
  }

  async function handleAutofill() {
    try {
      const competitors = await listEventCompetitors(tournamentId, eventId);
      const picked = competitors
        .filter(({ checkedInAt, id }) => checkedInAt !== null && !excludedIds.includes(id))
        .slice(0, Math.min(maxFencers, DEMO_POOL_SIZE))
        .map(({ id, firstName, lastName }) => ({ id, name: `${firstName} ${lastName}` }));
      setStrip(number);
      setFencers(picked);
    } catch (err) {
      toast({ description: errorMessage(err) });
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTimedOut(false);
    startTransition(async () => {
      try {
        await createPool({ eventId, poolStageId, number: poolNumber, strip, fencerIds: fencers.map(({ id }) => id) });
        toast({ description: `Pool ${poolNumber} added` });
        router.refresh();
        setOpen(false);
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
        <AutofillButton className="self-end" onAutofill={handleAutofill} />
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
