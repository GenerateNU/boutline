"use client";

import { Button } from "@/components/primitives/button";
import { Modal } from "@/components/primitives/modal";

import { useGenerateTableauButton } from "@/features/direct-elimination/hooks/use-generate-tableau-button";
import { GenerateTableauForm } from "./generate-tableau-form";

interface GenerateTableauButtonProps {
  tournamentId: string;
  eventId: string;
  directEliminationId: string | null;
  places: number[];
}

function GenerateTableauButton({ tournamentId, eventId, directEliminationId, places }: GenerateTableauButtonProps) {
  const { open, handleOpenChange, setPending, handleDrawn } = useGenerateTableauButton();

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Advance to DE"
      trigger={<Button className="self-start">Advance to DE</Button>}
    >
      <GenerateTableauForm
        tournamentId={tournamentId}
        eventId={eventId}
        directEliminationId={directEliminationId}
        places={places}
        onPendingChange={setPending}
        onDrawn={handleDrawn}
      />
    </Modal>
  );
}

export { GenerateTableauButton };
