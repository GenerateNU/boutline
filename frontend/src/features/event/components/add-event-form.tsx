"use client";

import { EventFields } from "@/features/event/components/event-fields";
import { Button } from "@/components/primitives/button";

import { useAddEventForm } from "@/features/event/hooks/use-add-event-form";

interface AddEventFormProps {
  tournamentId: string;
  // The loading screen draws the form with every control off until the page checks finish.
  disabled?: boolean;
}

export function AddEventForm({ tournamentId, disabled }: AddEventFormProps) {
  const { event, changeEvent, attempted, error, pending, handleSubmit } = useAddEventForm(tournamentId);

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-6">
        <EventFields
          event={event}
          attempted={attempted}
          onChange={changeEvent}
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
