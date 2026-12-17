"use client";

import { Button } from "@/components/primitives/button";

import { useConfirmPoolResults } from "@/features/pool-stage/hooks/use-confirm-pool-results";
import { PoolResultsConfirmedModal } from "./pool-results-confirmed-modal";

interface ConfirmPoolResultsButtonProps {
  tournamentId: string;
  eventId: string;
  poolStageId: string;
  directEliminationId: string | null;
  places: number[];
  disabled: boolean;
}

export function ConfirmPoolResultsButton({
  tournamentId,
  eventId,
  poolStageId,
  directEliminationId,
  places,
  disabled,
}: ConfirmPoolResultsButtonProps) {
  const { pending, confirmed, handleClick, closeModal } = useConfirmPoolResults(poolStageId);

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
