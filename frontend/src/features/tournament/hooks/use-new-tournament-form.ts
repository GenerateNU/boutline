import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useToast } from "@/components/primitives/toast";
import { demoRegistrationMessage } from "@/features/demo/lib/demo-registration-message";
import { registerDemoFencers } from "@/features/demo/services/register-demo-fencers";
import { errorMessage } from "@/lib/error-message";

import { TournamentField, useTournamentDraft } from "@/features/tournament/hooks/use-tournament-draft";
import {
  eventTitle,
  isBlankEvent,
  missingEventFields,
  missingTournamentFields,
} from "@/features/tournament/lib/tournament-draft-helpers";
import { DraftLocation } from "@/features/tournament/types/tournament-draft";
import { DEMO_TOOLS_ENABLED } from "@/features/demo/constants";
import { eventPagePath } from "@/features/event/lib/event-page-path";
import { useDraftSaving } from "./use-draft-saving";

export function useNewTournamentForm() {
  const router = useRouter();
  const { toast } = useToast();
  const {
    draft,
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
    const addDemoFencers = DEMO_TOOLS_ENABLED && draft.demoFencers;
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
        toast({ description: `Couldn't add the demo fencers: ${errorMessage(error)}. Import the demo CSV in Add Fencers.` });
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

  return {
    draft,
    isSaving,
    listedEvents,
    attempted,
    editing,
    selected,
    confirmingRemove,
    setConfirmingRemove,
    confirmingDiscard,
    setConfirmingDiscard,
    removalTitles,
    locationResetKey,
    errors,
    submitMessage,
    eventNoun,
    handleField,
    handleLocation,
    handleAddEvent,
    setEventSelected,
    clearSelected: () => setSelected(new Set()),
    toggleEditing,
    confirmRemove,
    handleRemoveSelected,
    handleDiscard,
    handleSubmit,
  };
}
