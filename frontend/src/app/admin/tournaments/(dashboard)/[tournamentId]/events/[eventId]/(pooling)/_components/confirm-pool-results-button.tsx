"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import type { PoolStage } from "@/types/pool-stage";
import { errorMessage } from "@/utils/error-message";

import { confirmPoolResults } from "../_services/confirm-pool-results";

interface ConfirmPoolResultsButtonProps {
  poolStage: Pick<PoolStage, "id" | "status">;
  pools: Pick<PoolBoard, "id" | "started_at" | "completed_at">[];
  disabled: boolean;
}

export function ConfirmPoolResultsButton({ poolStage, pools, disabled }: ConfirmPoolResultsButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        await confirmPoolResults(poolStage, pools);
        toast({ description: "Pool results confirmed" });
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
      // Also after a failure, since some pools may have ended before it and a retry must skip them.
      router.refresh();
    });
  }

  return (
    <Button size="sm" variant="outline" onClick={handleClick} disabled={disabled || pending} className="self-start">
      Confirm Pool Results
    </Button>
  );
}
