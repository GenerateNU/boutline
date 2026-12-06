import { useRef, useState } from "react";

import { errorMessage } from "@/utils/error-message";

import {
  createEvent,
  createTournament,
  deleteEvent,
  updateEvent,
  updateTournament,
} from "../_services/tournament-setup-api";
import { EventDraft, TournamentDraft } from "../_types/tournament-draft";
import {
  eventRequest,
  SavableTournamentDraft,
  tournamentRequest,
} from "../tournament-request-helpers";

const TOURNAMENT_KEY = "tournament";

const EVENT_FIELDS = [
  "name",
  "type",
  "date",
  "time",
  "weapon",
  "genderMix",
  "ageCategory",
  "ratingLevel",
  "format",
  "qualifier",
] as const;

interface DraftSavingOptions {
  draft: TournamentDraft;
  setTournamentId: (id: string) => void;
  setTournamentSaved: (saved: boolean) => void;
  updateEventWith: (id: string, update: (event: EventDraft) => EventDraft) => void;
  removeEvent: (id: string) => void;
}

interface SaveErrors {
  tournament: string | null;
  // Keyed by the event's local id; one line per thing that failed.
  events: Record<string, string[]>;
}

function withId(ids: ReadonlySet<string>, id: string, present: boolean) {
  const next = new Set(ids);
  if (present) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
}

function eventFieldsUnchanged(latest: EventDraft, snapshot: EventDraft) {
  return EVENT_FIELDS.every((field) => latest[field] === snapshot[field]);
}

// Sends the draft to the API: the tournament, then each event.
// Every server id is written back as soon as it arrives, so a retry resumes
// instead of creating the same thing twice.
export function useDraftSaving({
  draft,
  setTournamentId,
  setTournamentSaved,
  updateEventWith,
  removeEvent,
}: DraftSavingOptions) {
  // A ref, not state: two clicks in one render both see the same state, so only
  // a ref can stop the second one from sending a second POST.
  const inFlight = useRef(new Set<string>());
  const [tournamentSaving, setTournamentSaving] = useState(false);
  const [savingEvents, setSavingEvents] = useState<ReadonlySet<string>>(new Set());
  const [removingEvents, setRemovingEvents] = useState<ReadonlySet<string>>(new Set());
  const [errors, setErrors] = useState<SaveErrors>({ tournament: null, events: {} });

  function setEventErrors(localId: string, messages: string[]) {
    setErrors((current) => {
      const events = { ...current.events };
      if (messages.length > 0) {
        events[localId] = messages;
      } else {
        delete events[localId];
      }
      return { ...current, events };
    });
  }

  // Creates the tournament the first time and updates it after, so the events
  // below have an id to attach to. Returns that id, or null if it failed.
  async function saveTournament(): Promise<string | null> {
    if (inFlight.current.has(TOURNAMENT_KEY)) {
      return null;
    }
    inFlight.current.add(TOURNAMENT_KEY);
    setTournamentSaving(true);
    setErrors((current) => ({ ...current, tournament: null }));
    try {
      // Save is only reachable once missingTournamentFields passes, which requires a picked location.
      const body = tournamentRequest(draft as SavableTournamentDraft);
      if (draft.tournamentId) {
        await updateTournament(draft.tournamentId, body);
        setTournamentSaved(true);
        return draft.tournamentId;
      }
      const { id } = await createTournament(body);
      // Written before anything else can fail, so a retry updates instead of re-creating.
      setTournamentId(id);
      setTournamentSaved(true);
      return id;
    } catch (error) {
      setErrors((current) => ({ ...current, tournament: errorMessage(error) }));
      return null;
    } finally {
      inFlight.current.delete(TOURNAMENT_KEY);
      setTournamentSaving(false);
    }
  }

  // Creates the event the first time and updates it after.
  async function sendEvent(localId: string, snapshot: EventDraft, tournamentId: string) {
    const body = eventRequest(snapshot);
    if (snapshot.eventId) {
      await updateEvent(snapshot.eventId, body);
      return;
    }
    const { id } = await createEvent({ ...body, tournament_id: tournamentId });
    // Written right away, so a retry updates instead of creating a second event.
    updateEventWith(localId, (event) => ({ ...event, eventId: id }));
  }

  // Marks the card saved only if nothing changed while its request was out,
  // judged against the latest draft. The session-storage setter runs the updater
  // before returning, so the result is known by the next line.
  function markSavedIfUnchanged(localId: string, snapshot: EventDraft) {
    let marked = false;
    updateEventWith(localId, (latest) => {
      marked = eventFieldsUnchanged(latest, snapshot);
      return marked ? { ...latest, saved: true } : latest;
    });
    return marked;
  }

  // Uses the card as it was at click time; true only if it was sent and is now marked saved.
  async function saveEvent(localId: string, tournamentId: string): Promise<boolean> {
    const snapshot = draft.events.find((event) => event.id === localId);
    const key = `event:${localId}`;
    if (!snapshot || inFlight.current.has(key)) {
      return false;
    }
    inFlight.current.add(key);
    setSavingEvents((current) => withId(current, localId, true));
    setEventErrors(localId, []);
    try {
      await sendEvent(localId, snapshot, tournamentId);
      if (!markSavedIfUnchanged(localId, snapshot)) {
        setEventErrors(localId, ["This event changed while it was saving. Save it again."]);
        return false;
      }
      return true;
    } catch (error) {
      setEventErrors(localId, [errorMessage(error)]);
      return false;
    } finally {
      inFlight.current.delete(key);
      setSavingEvents((current) => withId(current, localId, false));
    }
  }

  // Deletes a saved card on the server before dropping it, so a failure leaves
  // the card (with its error) rather than hiding an event that still exists.
  async function removeEventCard(localId: string) {
    const eventId = draft.events.find((event) => event.id === localId)?.eventId;
    if (!eventId) {
      removeEvent(localId);
      return;
    }
    const key = `remove:${localId}`;
    if (inFlight.current.has(key)) {
      return;
    }
    inFlight.current.add(key);
    setRemovingEvents((current) => withId(current, localId, true));
    setEventErrors(localId, []);
    try {
      await deleteEvent(eventId);
      removeEvent(localId);
    } catch (error) {
      setEventErrors(localId, [`Couldn't remove this event: ${errorMessage(error)}`]);
    } finally {
      inFlight.current.delete(key);
      setRemovingEvents((current) => withId(current, localId, false));
    }
  }

  // What Create tournament runs: the tournament if it isn't saved, then every
  // unsaved card in parallel. Returns the tournament id only if all of it saved.
  async function saveUnsaved(): Promise<string | null> {
    const tournamentSaved = draft.saved && draft.tournamentId;
    const tournamentId = tournamentSaved ? draft.tournamentId! : await saveTournament();
    if (!tournamentId) {
      return null;
    }
    const unsaved = draft.events.filter((event) => !event.saved);
    const results = await Promise.all(unsaved.map((event) => saveEvent(event.id, tournamentId)));
    return results.every(Boolean) ? tournamentId : null;
  }

  return {
    tournamentSaving,
    savingEvents,
    removingEvents,
    errors,
    removeEventCard,
    saveUnsaved,
  };
}
