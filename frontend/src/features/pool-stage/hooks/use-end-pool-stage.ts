import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { endPoolStage } from "@/features/pool-stage/services/end-pool-stage";
import { errorMessage } from "@/lib/error-message";

export function useEndPoolStage(poolStageId: string, redirectTo?: string) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function end() {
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

  return { pending, end };
}
