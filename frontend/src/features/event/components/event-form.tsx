"use client";

import Link from "next/link";

import { BackButton } from "@/components/primitives/back-button";
import { Button } from "@/components/primitives/button";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { Text } from "@/components/primitives/text";

import { EventFields } from "@/features/event/components/event-fields";
import { useEventForm } from "@/features/event/hooks/use-event-form";
import { FORM_PATH } from "@/features/tournament/constants";

interface EventFormProps {
  // The draft event's local id, from Add Events or a card's edit pencil.
  eventId: string;
}

// Edits one event of the creation draft in place; nothing is sent to the server
// until Continue on the tournament form.
function EventForm({ eventId }: EventFormProps) {
  const {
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
  } = useEventForm(eventId);

  const header = (
    <>
      <BackButton href={FORM_PATH} className="self-start" />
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

  return (
    <>
      {header}
      <form onSubmit={handleContinue} className="flex flex-col gap-6">
        <EventFields
          event={event}
          attempted={attempted}
          onChange={handleChange}
        />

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
            onClick={requestDiscard}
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
