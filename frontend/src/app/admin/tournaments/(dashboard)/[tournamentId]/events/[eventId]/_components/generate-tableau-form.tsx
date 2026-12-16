"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/utils/error-message";

import { advancingCount } from "../_lib/advancing-count";
import { suggestedPercents } from "../_lib/suggested-percents";
import { checkTableauDrawn } from "../_services/check-tableau-drawn";
import { createDirectElimination } from "../_services/create-direct-elimination";
import { generateTableau } from "../_services/generate-tableau";

interface GenerateTableauFormProps {
  tournamentId: string;
  eventId: string;
  // Null creates the event's direct elimination before drawing.
  directEliminationId: string | null;
  // The pool stage ranking's places, best first, to preview how many fencers the cut keeps.
  places: number[];
  // Lets a modal around the form refuse to close mid-request.
  onPendingChange?: (pending: boolean) => void;
  onDrawn?: () => void;
}

function GenerateTableauForm({
  tournamentId,
  eventId,
  directEliminationId,
  places,
  onPendingChange,
  onDrawn,
}: GenerateTableauFormProps) {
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="Advance %"
        name="advance_percent"
        type="number"
        value={percent}
        onChange={(event) => setPercent(event.target.value)}
        min={1}
        max={100}
        required
        supportingText={validPercent && `${advancingCount(places, advancePercent)} of ${places.length} fencers advance`}
      />
      {suggestions.length > 0 && (
        <ChipGroup
          label="Suggested percentages by bracket size"
          value={percent}
          onValueChange={(value) => value && setPercent(value)}
          className="flex-wrap gap-2"
        >
          {suggestions.map(({ size, percent: suggested }) => (
            <ChipGroupItem key={size} value={String(suggested)}>
              {size} fencers · {suggested}%
            </ChipGroupItem>
          ))}
        </ChipGroup>
      )}
      {timedOut && (
        <p role="alert" className="text-sm text-red-dark">
          {REQUEST_TIMEOUT_MESSAGE}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {timedOut ? "Retry" : "Generate Tableau"}
      </Button>
    </form>
  );
}

export { GenerateTableauForm };
