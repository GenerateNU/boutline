import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { isValidPool } from "@/features/pool/lib/pool-limits";
import { RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { createPool } from "@/features/pool/services/create-pool";
import type { PickedFencer } from "@/features/pool/types/picked-fencer";

interface AddPoolOptions {
  eventId: string;
  poolStageId: string | null;
  maxFencers: number;
  nextNumber: number;
}

export function useAddPool({ eventId, poolStageId, maxFencers, nextNumber }: AddPoolOptions) {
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

  return { open, number, setNumber, strip, setStrip, fencers, setFencers, pending, timedOut, valid, handleOpenChange, handleSubmit };
}
