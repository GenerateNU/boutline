"use client";

import { Button } from "@/components/primitives/button";
import { useEndPoolStage } from "@/features/pool-stage/hooks/use-end-pool-stage";

interface EndPoolStageButtonProps {
  poolStageId: string;
  // Where to go once the stage has ended; without it the current page refreshes.
  redirectTo?: string;
}

function EndPoolStageButton({ poolStageId, redirectTo }: EndPoolStageButtonProps) {
  const { pending, end } = useEndPoolStage(poolStageId, redirectTo);

  return (
    <Button onClick={end} disabled={pending} className="self-start">
      End pool stage
    </Button>
  );
}

export { EndPoolStageButton };
