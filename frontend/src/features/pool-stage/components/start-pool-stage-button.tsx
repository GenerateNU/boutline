"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";
import { PoolStage } from "@/types/pool-stage";
import { errorMessage } from "@/utils/error-message";

function StartPoolStageButton({ poolStageId }: { poolStageId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        await apiRequest<PoolStage>(`/pool-stages/${encodeURIComponent(poolStageId)}/start`, {
          method: "POST",
        });
        toast({ description: "Pool stage started" });
        router.refresh();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <Button onClick={handleClick} disabled={pending} className="self-start">
      Start pool stage
    </Button>
  );
}

export { StartPoolStageButton };
