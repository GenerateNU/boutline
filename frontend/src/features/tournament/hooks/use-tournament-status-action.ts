import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { ApiError } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { updateTournamentStatus } from "@/features/tournament/services/update-tournament-status";

export function useTournamentStatusAction(tournamentId: string, action: "start" | "complete") {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  // A timed-out try may have gone through; a failed Retry keeps this set.
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    if (pending) {
      return;
    }
    if (!next && needsRefresh) {
      router.refresh();
    }
    setOpen(next);
    setError(null);
    setTimedOut(false);
    setNeedsRefresh(false);
  }

  function handleConfirm() {
    setError(null);
    setTimedOut(false);
    startTransition(async () => {
      try {
        await updateTournamentStatus(tournamentId, action);
        setOpen(false);
        router.refresh();
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          toast({ description: errorMessage(err) });
          router.refresh();
        } else if (err instanceof RequestTimeoutError) {
          setTimedOut(true);
          setNeedsRefresh(true);
        } else {
          setError(errorMessage(err));
        }
      }
    });
  }

  const message = timedOut ? REQUEST_TIMEOUT_MESSAGE : error;

  return { open, pending, timedOut, message, handleOpenChange, handleConfirm };
}
