"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { errorMessage } from "@/utils/error-message";

import { endPool } from "../_services/end-pool";
import { startPool } from "../_services/start-pool";

// Bouts start and end their pool on their own; this lets an admin force it by hand.
function PoolProgressButton({ pool }: { pool: PoolBoard }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  if (pool.status === "ended") {
    return null;
  }
  const starting = pool.status === "upcoming";

  function handleClick() {
    startTransition(async () => {
      try {
        await (starting ? startPool(pool.id) : endPool(pool.id));
        toast({ description: starting ? "Pool started" : "Pool ended" });
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
      // A refusal usually means the page was stale, so refresh either way.
      router.refresh();
    });
  }

  return (
    <Button size="sm" onClick={handleClick} disabled={pending}>
      {starting ? "Start Pool" : "End Pool"}
    </Button>
  );
}

export { PoolProgressButton };
