import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { fencerName } from "@/features/pool/lib/fencer-name";
import type { PoolBoard, PoolBout } from "@/features/pool/types/pool-board";
import { RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { updateBout } from "@/features/bout/services/update-bout";

interface EditBoutOptions {
  bout: PoolBout;
  pool: PoolBoard;
  onOpenChange: (open: boolean) => void;
}

export function useEditBout({ bout, pool, onOpenChange }: EditBoutOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [first, setFirst] = useState(bout.competitor_1_id);
  const [second, setSecond] = useState(bout.competitor_2_id);
  const [pending, startTransition] = useTransition();
  const [timedOut, setTimedOut] = useState(false);
  const options = pool.fencers.map((fencer) => ({ value: fencer.competitor_id, label: fencerName(fencer) }));

  function save(event: React.FormEvent) {
    event.preventDefault();
    setTimedOut(false);
    startTransition(async () => {
      try {
        await updateBout(bout.id, { competitor_1_id: first, competitor_2_id: second });
        toast({ description: "Bout updated" });
        onOpenChange(false);
        router.refresh();
      } catch (err) {
        if (err instanceof RequestTimeoutError) {
          setTimedOut(true);
        } else {
          toast({ description: errorMessage(err) });
        }
      }
    });
  }

  return { first, setFirst, second, setSecond, pending, timedOut, options, save };
}
