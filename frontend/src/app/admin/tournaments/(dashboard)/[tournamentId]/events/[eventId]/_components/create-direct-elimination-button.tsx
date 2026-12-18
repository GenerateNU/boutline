"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { useToast } from "@/components/primitives/toast";
import { createDirectElimination } from "@/app/admin/tournaments/(dashboard)/[tournamentId]/events/[eventId]/_services/create-direct-elimination";
import { errorMessage } from "@/lib/error-message";

interface CreateDirectEliminationButtonProps {
  eventId: string;
}

function CreateDirectEliminationButton({ eventId }: CreateDirectEliminationButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        await createDirectElimination(eventId);
        toast({ description: "Direct elimination created" });
        router.refresh();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <Button onClick={handleClick} disabled={pending}>
      Create direct elimination
    </Button>
  );
}

export { CreateDirectEliminationButton };
