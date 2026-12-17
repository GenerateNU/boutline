import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import type { TournamentEvent } from "@/features/event/types/event";
import { deleteEvent } from "@/features/event/services/delete-event";
import { errorMessage } from "@/lib/error-message";

export function useAdminEventCard(event: TournamentEvent) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirmDelete() {
    startTransition(async () => {
      try {
        await deleteEvent(event.id);
        router.refresh();
        toast({ description: `Deleted ${event.name}` });
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
      setConfirming(false);
    });
  }

  return { confirming, setConfirming, pending, confirmDelete };
}
