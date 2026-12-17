import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { EventDraft } from "@/features/tournament/types/tournament-draft";
import { createEvent } from "@/features/tournament/services/tournament-setup-api";
import { missingEventFields, newEventDraft } from "@/features/tournament/lib/tournament-draft-helpers";
import { eventRequest } from "@/features/tournament/lib/tournament-request-helpers";
import { errorMessage } from "@/lib/error-message";

export function useAddEventForm(tournamentId: string) {
  const router = useRouter();
  const [event, setEvent] = useState(() => newEventDraft());
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(submit: React.FormEvent<HTMLFormElement>) {
    submit.preventDefault();
    if (missingEventFields(event).length > 0) {
      setAttempted(true);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        await createEvent({ tournament_id: tournamentId, ...eventRequest(event) });
        router.push(`/admin/tournaments/${tournamentId}/events`);
        // The dashboard header's dates and Start button come from the layout, which a push keeps.
        router.refresh();
      } catch (err) {
        setError(errorMessage(err));
      }
    });
  }

  function changeEvent(patch: Partial<EventDraft>) {
    setEvent((current) => ({ ...current, ...patch }));
  }

  return { event, changeEvent, attempted, error, pending, handleSubmit };
}
