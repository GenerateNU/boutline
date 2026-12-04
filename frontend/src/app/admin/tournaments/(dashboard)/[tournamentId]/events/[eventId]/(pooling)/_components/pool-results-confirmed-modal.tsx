"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { TextField } from "@/components/primitives/text-field";
import { useToast } from "@/components/primitives/toast";
import { apiRequest } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import type { DirectElimination } from "@/types/direct-elimination";
import { errorMessage } from "@/utils/error-message";

import { generateTableau } from "../../_services/generate-tableau";

interface PoolResultsConfirmedModalProps {
  tournamentId: string;
  eventId: string;
  directEliminationId: string | null;
  onClose: () => void;
}

export function PoolResultsConfirmedModal({
  tournamentId,
  eventId,
  directEliminationId,
  onClose,
}: PoolResultsConfirmedModalProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [timedOut, setTimedOut] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const advancePercent = Number(new FormData(event.currentTarget).get("advance_percent"));
    setTimedOut(false);
    startTransition(async () => {
      try {
        const id =
          directEliminationId ??
          (
            await apiRequest<DirectElimination>("/direct-eliminations", {
              method: "POST",
              body: JSON.stringify({ event_id: eventId }),
            })
          ).id;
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
    <Modal
      open
      onOpenChange={(open) => !open && !pending && onClose()}
      title="Pool Results have been confirmed!"
      description="Draw the tableau from these results now, or later from the Pools view."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField
          label="Advance %"
          name="advance_percent"
          type="number"
          defaultValue={100}
          min={1}
          max={100}
          required
        />
        {timedOut && (
          <p role="alert" className="text-sm text-red-dark">
            {REQUEST_TIMEOUT_MESSAGE}
          </p>
        )}
        <ModalFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
            Later
          </Button>
          <Button type="submit" disabled={pending}>
            {timedOut ? "Retry" : "Generate Tableau"}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
