"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/utils/error-message";

import { advancingCount } from "../_lib/advancing-count";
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
}

function GenerateTableauForm({
  tournamentId,
  eventId,
  directEliminationId,
  places,
  onPendingChange,
}: GenerateTableauFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [timedOut, setTimedOut] = useState(false);
  const [percent, setPercent] = useState("100");
  // Kept so a retry after a failed draw reuses the direct elimination instead of creating another.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const advancePercent = Number(percent);
  const validPercent = Number.isInteger(advancePercent) && advancePercent >= 1 && advancePercent <= 100;

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTimedOut(false);
    startTransition(async () => {
      try {
        let id = directEliminationId ?? createdId;
        if (id === null) {
          id = (await createDirectElimination(eventId)).id;
          setCreatedId(id);
        }
        await generateTableau(id, advancePercent);
        toast({ description: "Tableau drawn" });
        router.push(`/tournaments/${tournamentId}/events/${eventId}/tableau`);
      } catch (err) {
        if (err instanceof RequestTimeoutError) {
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
