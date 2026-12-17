"use client";

import { Button } from "@/components/primitives/button";

import { useCreateDirectElimination } from "@/features/direct-elimination/hooks/use-create-direct-elimination";

interface CreateDirectEliminationButtonProps {
  eventId: string;
}

function CreateDirectEliminationButton({ eventId }: CreateDirectEliminationButtonProps) {
  const { pending, handleClick } = useCreateDirectElimination(eventId);

  return (
    <Button onClick={handleClick} disabled={pending}>
      Create direct elimination
    </Button>
  );
}

export { CreateDirectEliminationButton };
