"use client";

import { useState } from "react";

import { Modal } from "@/components/primitives/modal";

import { GenerateTableauForm } from "../../_components/generate-tableau-form";

interface PoolResultsConfirmedModalProps {
  eventId: string;
  directEliminationId: string | null;
  places: number[];
  onClose: () => void;
}

export function PoolResultsConfirmedModal({
  eventId,
  directEliminationId,
  places,
  onClose,
}: PoolResultsConfirmedModalProps) {
  const [pending, setPending] = useState(false);

  return (
    <Modal open onOpenChange={(open) => !open && !pending && onClose()} title="Pool Results have been confirmed!">
      <GenerateTableauForm
        eventId={eventId}
        directEliminationId={directEliminationId}
        places={places}
        onPendingChange={setPending}
        onDrawn={onClose}
      />
    </Modal>
  );
}
