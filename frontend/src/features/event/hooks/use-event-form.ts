import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { errorMessage } from "@/lib/error-message";
import { useHydrated } from "@/hooks/use-hydrated";

import { useTournamentDraft } from "@/features/tournament/hooks/use-tournament-draft";
import { deleteDraftEvent } from "@/features/tournament/services/tournament-setup-api";
import { EventDraft } from "@/features/tournament/types/tournament-draft";
import { missingEventFields } from "@/features/tournament/lib/tournament-draft-helpers";
import { FORM_PATH } from "@/features/tournament/constants";

export function useEventForm(eventId: string) {
  const router = useRouter();
  // The draft lives in sessionStorage, which the server render can't see; waiting
  // for hydration keeps "isn't in the draft" from flashing before it loads.
  const hydrated = useHydrated();
  const { draft, updateEvent, removeEvent } = useTournamentDraft();
  const [attempted, setAttempted] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [discardError, setDiscardError] = useState<string>();
  // Set once discarded, so the emptied draft doesn't flash "isn't in the draft" on the way out.
  const [discarded, setDiscarded] = useState(false);
  const [discarding, startDiscard] = useTransition();
  const event = draft.events.find((draftEvent) => draftEvent.id === eventId);

  // An event sent by an earlier, partly failed Continue is sent again once edited.
  function handleChange(patch: Partial<EventDraft>) {
    updateEvent(eventId, { ...patch, saved: false });
  }

  // A sent event is deleted on the server first, so a failure keeps it rather than
  // hiding an event that still exists.
  function handleDiscard() {
    const sentId = event?.eventId;
    startDiscard(async () => {
      try {
        if (sentId) {
          await deleteDraftEvent(sentId);
        }
        setDiscarded(true);
        removeEvent(eventId);
        router.push(FORM_PATH);
      } catch (error) {
        setDiscardError(`Couldn't discard this event: ${errorMessage(error)}`);
        setConfirmingDiscard(false);
      }
    });
  }

  function handleContinue(submit: React.FormEvent<HTMLFormElement>) {
    submit.preventDefault();
    if (event && missingEventFields(event).length > 0) {
      setAttempted(true);
      return;
    }
    router.push(FORM_PATH);
  }

  function requestDiscard() {
    setDiscardError(undefined);
    setConfirmingDiscard(true);
  }

  return {
    hydrated,
    event,
    discarded,
    attempted,
    confirmingDiscard,
    setConfirmingDiscard,
    discardError,
    discarding,
    handleChange,
    handleDiscard,
    handleContinue,
    requestDiscard,
  };
}
