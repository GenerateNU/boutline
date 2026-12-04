"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import type { PoolStage } from "@/types/pool-stage";
import { errorMessage } from "@/utils/error-message";

import { confirmPoolResults } from "../_services/confirm-pool-results";
import { PoolResultsConfirmedModal } from "./pool-results-confirmed-modal";

interface ConfirmPoolResultsButtonProps {
  tournamentId: string;
  eventId: string;
  poolStage: Pick<PoolStage, "id" | "status">;
  pools: Pick<PoolBoard, "id" | "started_at" | "completed_at">[];
  directEliminationId: string | null;
  places: number[];
  disabled: boolean;
}

export function ConfirmPoolResultsButton({
  tournamentId,
  eventId,
  poolStage,
  pools,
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
        await confirmPoolResults(poolStage, pools);
        setConfirmed(true);
      } catch (err) {
        toast({ description: errorMessage(err) });
        // Some pools may have ended before the failure, and a retry must skip them.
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
          tournamentId={tournamentId}
          eventId={eventId}
          directEliminationId={directEliminationId}
          places={places}
          onClose={closeModal}
        />
      )}
    </>
  );
}
