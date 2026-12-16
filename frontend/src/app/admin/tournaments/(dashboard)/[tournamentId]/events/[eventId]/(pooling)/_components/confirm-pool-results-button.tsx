"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import { errorMessage } from "@/utils/error-message";

import { confirmPoolResults } from "../_services/confirm-pool-results";
import { PoolResultsConfirmedModal } from "./pool-results-confirmed-modal";

interface ConfirmPoolResultsButtonProps {
  eventId: string;
  poolStageId: string;
  directEliminationId: string | null;
  places: number[];
  disabled: boolean;
}

export function ConfirmPoolResultsButton({
  eventId,
  poolStageId,
  directEliminationId,
  places,
  disabled,
}: ConfirmPoolResultsButtonProps) {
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

  return (
    <>
      <Button size="sm" variant="outline" onClick={handleClick} disabled={disabled || pending} className="self-start">
        Confirm Pool Results
      </Button>
      {confirmed && (
        <PoolResultsConfirmedModal
          eventId={eventId}
          directEliminationId={directEliminationId}
          places={places}
          onClose={closeModal}
        />
      )}
    </>
  );
}
