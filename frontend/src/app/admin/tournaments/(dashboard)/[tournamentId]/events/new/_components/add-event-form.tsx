"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { EventFields } from "@/app/admin/tournaments/new/_components/event-fields";
import { createEvent } from "@/app/admin/tournaments/new/_services/tournament-setup-api";
import { missingEventFields, newEventDraft } from "@/app/admin/tournaments/new/tournament-draft-helpers";
import { eventRequest } from "@/app/admin/tournaments/new/tournament-request-helpers";
import { Button } from "@/components/primitives/button";
import { errorMessage } from "@/utils/error-message";

interface AddEventFormProps {
  tournamentId: string;
  // Names of the tournament's events, so Autofill picks a different demo event.
  takenNames: string[];
  // The loading screen draws the form with every control off until the page checks finish.
  disabled?: boolean;
}

export function AddEventForm({ tournamentId, takenNames, disabled }: AddEventFormProps) {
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

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-6">
        <EventFields
          event={event}
          attempted={attempted}
          takenNames={takenNames}
          onChange={(patch) => setEvent((current) => ({ ...current, ...patch }))}
        />
        <div className="flex flex-col gap-3 lg:max-w-mobile">
          {error && (
            <p role="alert" className="text-xs text-red-dark">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            Add Event
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
