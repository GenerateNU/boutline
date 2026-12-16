"use client";

import { cn } from "cn";
import ExpandMoreOutlined from "@mui/icons-material/ExpandMoreOutlined";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/primitives/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/primitives/collapsible";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { SelectionBar } from "@/components/primitives/selection-bar";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { AutofillButton } from "@/features/demo/components/autofill-button";
import { withDemoDraft } from "@/lib/demo/demo-tournament-draft";
import { demoRegistrationMessage } from "@/lib/demo/demo-registration-message";
import { registerDemoFencers } from "@/services/demo/register-demo-fencers";
import { errorMessage } from "@/lib/error-message";

import { useDraftSaving } from "../_hooks/use-draft-saving";
import { TournamentField, useTournamentDraft } from "@/features/tournament/hooks/use-tournament-draft";
import {
  EVENT_FIELD_LABELS,
  eventTitle,
  isBlankEvent,
  missingEventFields,
  missingTournamentFields,
} from "@/lib/tournament/tournament-draft-helpers";
import { DraftLocation } from "@/types/tournament-draft";
import { EventRow } from "./event-row";
import { TournamentFields } from "./tournament-fields";

function eventPagePath(localId: string) {
  return `/admin/tournaments/new/event?id=${encodeURIComponent(localId)}`;
}

function NewTournamentForm() {
  const router = useRouter();
  const { toast } = useToast();
  const {
    draft,
    updateDraft,
    setField,
    setLocation,
    setTournamentId,
    setTournamentSaved,
    addEvent,
    updateEventWith,
    removeEvent,
    clear,
    removeBlankEvents,
  } = useTournamentDraft();
  const eventsHeadingId = useId();
  const [attempted, setAttempted] = useState(false);
  const [editing, setEditing] = useState(false);
  // Local ids of the events checked in edit mode.
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Captured when the confirmation opens, so its title doesn't change while it fades out.
  const [removalTitles, setRemovalTitles] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [locationResetKey, setLocationResetKey] = useState(0);
  const [registering, setRegistering] = useState(false);
  const { tournamentSaving, savingEvents, removingEvents, errors, removeEventCard, saveUnsaved } = useDraftSaving({
    draft,
    setTournamentId,
    setTournamentSaved,
    updateEventWith,
    removeEvent,
  });
  const isSaving = tournamentSaving || savingEvents.size > 0 || removingEvents.size > 0 || registering;
  // A just-added event stays out of the list until something is filled in, so it can't
  // flash as "Event 1" while its page opens; removeBlankEvents drops it if it never is.
  const listedEvents = draft.events.filter((draftEvent) => !isBlankEvent(draftEvent));
  // Set once the tournament is created. The draft is cleared when the dashboard replaces
  // this page, not before, so the emptied fields never flash blank and invalid on screen.
  const created = useRef(false);

  useEffect(() => {
    // A cleanup, so it runs when the form unmounts: once the dashboard has replaced it.
    return () => {
      if (created.current) {
        clear();
      }
    };
  }, [clear]);

  // An event added and left without anything filled in (Add Events, then Back) is
  // dropped when this page shows, so it can't block Continue with "Finish Event 1".
  useEffect(() => {
    removeBlankEvents();
  }, [removeBlankEvents]);

  // A tournament already sent by an earlier, partly failed Continue is sent again once edited.
  function handleField(field: TournamentField, value: string) {
    setField(field, value);
    if (draft.saved) {
      setTournamentSaved(false);
    }
  }

  function handleLocation(location: DraftLocation | null) {
    setLocation(location);
    if (draft.saved) {
      setTournamentSaved(false);
    }
  }

  // Remounting TournamentFields makes the location input show the filled-in place.
  function handleAutofill() {
    updateDraft((current) => withDemoDraft(current));
    setLocationResetKey((key) => key + 1);
    setAttempted(false);
    setSubmitError(null);
  }

  function handleAddEvent() {
    router.push(eventPagePath(addEvent()));
  }

  function setEventSelected(localId: string, isSelected: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (isSelected) {
        next.add(localId);
      } else {
        next.delete(localId);
      }
      return next;
    });
  }

  function toggleEditing() {
    setEditing(!editing);
    setSelected(new Set());
  }

  function confirmRemove() {
    setRemovalTitles(
      listedEvents
        .map((draftEvent, index) => ({ id: draftEvent.id, title: eventTitle(draftEvent, index) }))
        .filter(({ id }) => selected.has(id))
        .map(({ title }) => title),
    );
    setConfirmingRemove(true);
  }

  // A removal that fails keeps its event, with the error under its card. Removing
  // every event also leaves edit mode, which has nothing left to edit.
  async function handleRemoveSelected() {
    const ids = [...selected];
    setConfirmingRemove(false);
    setSelected(new Set());
    if (ids.length === listedEvents.length) {
      setEditing(false);
    }
    await Promise.all(ids.map((localId) => removeEventCard(localId)));
  }

  // Remounting TournamentFields drops its location search state along with the draft,
  // instead of leaving a typed query and suggestions stranded under a cleared field.
  function handleDiscard() {
    setConfirmingDiscard(false);
    clear();
    setAttempted(false);
    setEditing(false);
    setSelected(new Set());
    setSubmitError(null);
    setSaveFailed(false);
    setLocationResetKey((key) => key + 1);
  }

  // The browser's required check accepts a field of spaces, and events are filled in
  // on their own page, so both are checked here. Whatever isn't saved yet is then
  // sent, and the draft is cleared only once all of it is on the server.
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveFailed(false);
    if (missingTournamentFields(draft).length > 0) {
      setAttempted(true);
      setSubmitError(null);
      return;
    }
    if (listedEvents.length === 0) {
      setSubmitError("Add at least one event before creating the tournament.");
      return;
    }
    const incomplete = listedEvents
      .map((draftEvent, index) => ({ draftEvent, title: eventTitle(draftEvent, index) }))
      .filter(({ draftEvent }) => !draftEvent.saved && missingEventFields(draftEvent).length > 0);
    if (incomplete.length > 0) {
      setSubmitError(`Finish ${incomplete.map(({ title }) => title).join(", ")} before creating the tournament.`);
      return;
    }
    setSubmitError(null);
    // Read before the awaits, so a stale closure can't change it.
    const addDemoFencers = draft.demoFencers;
    const tournamentId = await saveUnsaved();
    if (!tournamentId) {
      setSaveFailed(true);
      return;
    }
    if (addDemoFencers) {
      setRegistering(true);
      try {
        toast({ description: demoRegistrationMessage(await registerDemoFencers(tournamentId)) });
      } catch (error) {
        toast({ description: `Couldn't add the demo fencers: ${errorMessage(error)}. Use Autofill in Add Fencers.` });
      }
    }
    created.current = true;
    router.push(`/admin/tournaments/${tournamentId}`);
  }

  // Derived from the save errors, so it goes away once a retry fixes them.
  function saveFailureMessage() {
    if (errors.tournament) {
      return `Couldn't save the tournament details: ${errors.tournament}`;
    }
    const failedTitles = listedEvents
      .map((draftEvent, index) => ({ id: draftEvent.id, title: eventTitle(draftEvent, index) }))
      .filter(({ id }) => errors.events[id])
      .map(({ title }) => title);
    return failedTitles.length > 0
      ? `Couldn't save ${failedTitles.join(", ")}. Fix the errors under each event and try again.`
      : null;
  }

  const submitMessage = saveFailed ? saveFailureMessage() : submitError;
  const eventNoun = removalTitles.length === 1 ? "event" : "events";

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-6", editing && selected.size > 0 && "pb-36")}>
      <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-6">
        <AutofillButton onAutofill={handleAutofill} className="self-end" />
        <TournamentFields
          key={locationResetKey}
          draft={draft}
          onField={handleField}
          onLocation={handleLocation}
          attempted={attempted}
        />

        <Collapsible defaultOpen>
          <div className="relative flex items-center justify-between">
            <Text as="h2" id={eventsHeadingId} variant="title" className="text-lg font-medium text-obsidian">
              Create Events
            </Text>
            {/* A button can't hold the heading, so the trigger is the chevron and its
                ::after stretches over the header to keep the whole row clickable. */}
            <CollapsibleTrigger
              aria-labelledby={eventsHeadingId}
              className="group/trigger flex shrink-0 cursor-pointer items-center outline-none after:absolute after:-inset-2 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              <ExpandMoreOutlined
                aria-hidden
                className="size-5 text-neutral-secondary transition-transform group-data-[state=open]/trigger:rotate-180"
              />
            </CollapsibleTrigger>
          </div>
          {/* The negative margin and matching padding leave room for focus rings,
              which the animation's overflow-hidden would otherwise clip. */}
          <CollapsibleContent className="-mx-1 -mb-1 px-1 pb-1">
            <div className="flex flex-col gap-3 pt-3">
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={handleAddEvent}>
                  Add Events
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={editing ? "filled" : "outline"}
                  disabled={listedEvents.length === 0}
                  onClick={toggleEditing}
                >
                  {editing ? "Exit Edit Mode" : "Edit Mode"}
                </Button>
              </div>
              <ul
                aria-label="Events"
                className="flex flex-col gap-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-4"
              >
                {listedEvents.map((draftEvent, index) => (
                  <EventRow
                    key={draftEvent.id}
                    title={eventTitle(draftEvent, index)}
                    edit={
                      editing && !isSaving
                        ? {
                            href: eventPagePath(draftEvent.id),
                            selected: selected.has(draftEvent.id),
                            onSelectedChange: (isSelected) => setEventSelected(draftEvent.id, isSelected),
                          }
                        : undefined
                    }
                    errors={errors.events[draftEvent.id] ?? []}
                    missing={
                      draftEvent.saved ? [] : missingEventFields(draftEvent).map((field) => EVENT_FIELD_LABELS[field])
                    }
                  />
                ))}
              </ul>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </fieldset>

      <div className="flex flex-col gap-3 lg:max-w-mobile">
        {submitMessage ? (
          <p role="alert" className="text-xs text-red-dark">
            {submitMessage}
          </p>
        ) : null}
        <Button
          type="button"
          variant="tonal"
          className="w-full"
          disabled={isSaving}
          onClick={() => setConfirmingDiscard(true)}
        >
          Discard Tournament
        </Button>
        <Button type="submit" className="w-full" disabled={isSaving}>
          Continue
        </Button>
      </div>

      {editing && selected.size > 0 ? (
        <SelectionBar count={selected.size} onClear={() => setSelected(new Set())}>
          <Button type="button" variant="outline" disabled={isSaving} onClick={confirmRemove}>
            Remove
          </Button>
        </SelectionBar>
      ) : null}

      <Modal
        open={confirmingRemove}
        onOpenChange={setConfirmingRemove}
        title={`Are you sure you would like to delete ${eventNoun} ${removalTitles.join(", ")}?`}
      >
        {/* The labels are too long to sit side by side, so the buttons stack. */}
        <ModalFooter className="grid-cols-1">
          <Button type="button" variant="outline" onClick={() => setConfirmingRemove(false)}>
            No, I changed my mind
          </Button>
          <Button type="button" variant="destructive" onClick={handleRemoveSelected}>
            Yes, I want to delete {eventNoun}
          </Button>
        </ModalFooter>
      </Modal>

      <ConfirmDeleteModal
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title="Discard Tournament?"
        pending={false}
        onConfirm={handleDiscard}
      />
    </form>
  );
}

export { NewTournamentForm };
