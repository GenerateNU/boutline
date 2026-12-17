import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { errorMessage } from "@/lib/error-message";

import { confirmPoolResults } from "@/features/pool-stage/services/confirm-pool-results";

export function useConfirmPoolResults(poolStageId: string) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [confirmed, setConfirmed] = useState(false);

  function handleClick() {
    startTransition(async () => {
      try {
        await confirmPoolResults(poolStageId);
        setConfirmed(true);
      } catch (err) {
        toast({ description: errorMessage(err) });
        // Refusal means the page was stale.
        router.refresh();
      }
    });
  }

  // The refresh waits for the modal: once the page sees the ended stage, it replaces this button.
  function closeModal() {
    setConfirmed(false);
    router.refresh();
  }

  return { pending, confirmed, handleClick, closeModal };
}
