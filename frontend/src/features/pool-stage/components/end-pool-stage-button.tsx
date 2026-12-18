"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import { endPoolStage } from "@/features/pool-stage/services/end-pool-stage";
import { errorMessage } from "@/lib/error-message";

interface EndPoolStageButtonProps {
  poolStageId: string;
  // Where to go once the stage has ended; without it the current page refreshes.
  redirectTo?: string;
}

function EndPoolStageButton({ poolStageId, redirectTo }: EndPoolStageButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        await endPoolStage(poolStageId);
        toast({ description: "Pool stage ended" });
        if (redirectTo) {
          router.push(redirectTo);
        } else {
          router.refresh();
        }
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <Button onClick={handleClick} disabled={pending} className="self-start">
      End pool stage
    </Button>
  );
}

export { EndPoolStageButton };
