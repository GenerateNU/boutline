import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { fencerName } from "@/features/pool/lib/fencer-name";
import { fencersByPosition } from "@/features/pool/lib/fencers-by-position";
import { stripBody, stripNumber } from "@/features/pool/lib/pool-strip";
import { isValidPool } from "@/features/pool/lib/pool-limits";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { updatePool } from "@/features/pool/services/update-pool";
import type { PickedFencer } from "@/features/pool/types/picked-fencer";

function poolFencers(pool: PoolBoard): PickedFencer[] {
  return fencersByPosition(pool).map((fencer) => ({ id: fencer.competitor_id, name: fencerName(fencer) }));
}

interface EditPoolOptions {
  pool: PoolBoard;
  onOpenChange: (open: boolean) => void;
  maxFencers: number;
}

export function useEditPool({ pool, onOpenChange, maxFencers }: EditPoolOptions) {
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

  return { number, setNumber, strip, setStrip, fencers, setFencers, pending, timedOut, valid, handleSubmit };
}
