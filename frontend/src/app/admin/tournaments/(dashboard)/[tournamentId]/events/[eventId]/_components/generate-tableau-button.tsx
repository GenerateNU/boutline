"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Modal } from "@/components/primitives/modal";

import { GenerateTableauForm } from "./generate-tableau-form";

interface GenerateTableauButtonProps {
  tournamentId: string;
  eventId: string;
  directEliminationId: string | null;
  places: number[];
}

function GenerateTableauButton({ tournamentId, eventId, directEliminationId, places }: GenerateTableauButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !pending && setOpen(next)}
      title="Advance to DE"
      trigger={<Button className="self-start">Advance to DE</Button>}
    >
      <GenerateTableauForm
        tournamentId={tournamentId}
        eventId={eventId}
        directEliminationId={directEliminationId}
        places={places}
        onPendingChange={setPending}
        onDrawn={() => {
          setPending(false);
          setOpen(false);
        }}
      />
    </Modal>
  );
}

export { GenerateTableauButton };
