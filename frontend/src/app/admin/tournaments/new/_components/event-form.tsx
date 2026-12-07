"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";

import { BackButton } from "@/components/primitives/back-button";
import { Button } from "@/components/primitives/button";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { Text } from "@/components/primitives/text";
import { errorMessage } from "@/utils/error-message";

import { useTournamentDraft } from "../_hooks/use-tournament-draft";
import { deleteEvent } from "../_services/tournament-setup-api";
import { EventDraft } from "../_types/tournament-draft";
import { isBlankEvent, missingEventFields } from "../tournament-draft-helpers";
import { EventFields } from "./event-fields";

const FORM_PATH = "/admin/tournaments/new";

const subscribe = () => () => {};

interface EventFormProps {
  // The draft event's local id, from Add Events or a card's edit pencil.
  eventId: string;
}

// Edits one event of the creation draft in place; nothing is sent to the server
// until Continue on the tournament form.
function EventForm({ eventId }: EventFormProps) {
  const router = useRouter();
  // The draft lives in sessionStorage, which the server render can't see; waiting
  // for hydration keeps "isn't in the draft" from flashing before it loads.
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const { draft, updateEvent, removeEvent } = useTournamentDraft();
  const [attempted, setAttempted] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [discardError, setDiscardError] = useState<string>();
  // Set once discarded, so the emptied draft doesn't flash "isn't in the draft" on the way out.
  const [discarded, setDiscarded] = useState(false);
  const [discarding, startDiscard] = useTransition();
  const event = draft.events.find((draftEvent) => draftEvent.id === eventId);

  // A started but unfinished event can't be backed out of: mark its fields and stay.
  // A blank one still goes back, and the tournament page drops it.
  function handleBack(click: React.MouseEvent<HTMLAnchorElement>) {
    if (event && !isBlankEvent(event) && missingEventFields(event).length > 0) {
      click.preventDefault();
      setAttempted(true);
    }
  }

  const header = (
    <>
      <BackButton href={FORM_PATH} className="self-start" onClick={handleBack} />
      <h1 className="text-xl font-medium text-brand">Create Event</h1>
    </>
  );

  if (!hydrated) {
    return header;
  }
  if (!event) {
    if (discarded) {
      return header;
    }
    return (
      <>
        {header}
        <Text variant="muted">
          This event isn&apos;t in the tournament draft any more.{" "}
          <Link href={FORM_PATH} className="text-blue underline">
            Back to the tournament
          </Link>
        </Text>
      </>
    );
  }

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
          await deleteEvent(sentId);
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

  return (
    <>
      {header}
      <form onSubmit={handleContinue} className="flex flex-col gap-6">
        <EventFields event={event} attempted={attempted} onChange={handleChange} />

        <div className="flex flex-col gap-3 lg:max-w-mobile">
          {discardError ? (
            <p role="alert" className="text-xs text-red-dark">
              {discardError}
            </p>
          ) : null}
          <Button
            type="button"
            variant="tonal"
            className="w-full"
            onClick={() => {
              setDiscardError(undefined);
              setConfirmingDiscard(true);
            }}
          >
            Discard Event
          </Button>
          <Button type="submit" className="w-full">
            Continue
          </Button>
        </div>
      </form>

      <ConfirmDeleteModal
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title="Discard Event?"
        pending={discarding}
        onConfirm={handleDiscard}
      />
    </>
  );
}

export { EventForm };
