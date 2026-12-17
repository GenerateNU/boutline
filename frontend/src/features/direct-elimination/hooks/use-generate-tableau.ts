import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import { suggestedPercents } from "@/features/direct-elimination/lib/suggested-percents";
import { checkTableauDrawn } from "@/features/tableau/services/check-tableau-drawn";
import { createDirectElimination } from "@/features/direct-elimination/services/create-direct-elimination";
import { generateTableau } from "@/features/direct-elimination/services/generate-tableau";

interface GenerateTableauOptions {
  tournamentId: string;
  eventId: string;
  directEliminationId: string | null;
  places: number[];
  onPendingChange?: (pending: boolean) => void;
  onDrawn?: () => void;
}

export function useGenerateTableau({
  tournamentId,
  eventId,
  directEliminationId,
  places,
  onPendingChange,
  onDrawn,
}: GenerateTableauOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [timedOut, setTimedOut] = useState(false);
  const [percent, setPercent] = useState("100");
  const advancePercent = Number(percent);
  const validPercent = Number.isInteger(advancePercent) && advancePercent >= 1 && advancePercent <= 100;
  const suggestions = suggestedPercents(places.length);

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  // A failed retry is still a success if the timed-out draw went through.
  async function drawnByTimedOutRequest() {
    try {
      return await checkTableauDrawn(eventId);
    } catch {
      return false;
    }
  }

  // The admin tableau tab, since the spectator tableau has no way back.
  function finishDraw() {
    onDrawn?.();
    router.push(`/admin/tournaments/${tournamentId}/events/${eventId}/tableau`);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const retryingAfterTimeout = timedOut;
    setTimedOut(false);
    startTransition(async () => {
      try {
        const id = directEliminationId ?? (await createDirectElimination(eventId)).id;
        await generateTableau(id, advancePercent);
        toast({ description: "Tableau drawn" });
        finishDraw();
      } catch (err) {
        if (retryingAfterTimeout && (await drawnByTimedOutRequest())) {
          finishDraw();
        } else if (err instanceof RequestTimeoutError) {
          setTimedOut(true);
        } else {
          toast({ description: errorMessage(err) });
        }
      }
    });
  }

  return { pending, timedOut, percent, setPercent, advancePercent, validPercent, suggestions, handleSubmit };
}
