import { useCallback } from "react";

import { ACCOUNT_STORAGE_PREFIX } from "@/features/auth/services/account-storage";
import { useSessionStorage } from "@/lib/hooks/use-session-storage";
import { CompetitorImportRow } from "@/types/competitor-import";

import { DraftLocation, EventDraft, FencerDraft, TournamentDraft } from "../_types/tournament-draft";
import {
  EMPTY_TOURNAMENT_DRAFT,
  importFencers,
  isBlankEvent,
  newEventDraft,
  newFencerDraft,
  withoutFencer,
} from "../tournament-draft-helpers";

// Account-scoped, so logging out clears it. The version suffix matters: earlier
// keys held a different shape, and reading one back would crash this form —
// location used to be a string and is now an object, so a stale draft would
// reach .trim() on an object. A bump abandons in-flight drafts, which is fine
// for a tab-scoped draft of a short form, and needs no migration code.
const DRAFT_KEY = `${ACCOUNT_STORAGE_PREFIX}tournament-creation-draft-v2`;

// Only the string-valued fields. location has its own setter, because it is an
// object and widening this one would make every caller prove which it meant.
type TournamentField = Exclude<
  keyof TournamentDraft,
  "events" | "saved" | "tournamentId" | "location"
>;

// The whole creation form, events and fencers included, kept in sessionStorage
// so a reload doesn't lose it. Every change goes through an updater so it
// applies to the latest draft, even after an awaited CSV parse.
export function useTournamentDraft() {
  const [draft, setDraft] = useSessionStorage(DRAFT_KEY, EMPTY_TOURNAMENT_DRAFT);

  function updateEvents(update: (events: EventDraft[]) => EventDraft[]) {
    setDraft((current) => ({ ...current, events: update(current.events) }));
  }

  function updateEvent(id: string, patch: Partial<EventDraft>) {
    updateEvents((events) => events.map((event) => (event.id === id ? { ...event, ...patch } : event)));
  }

  // The updater form lets an async save write its result onto the latest event,
  // not the copy it started from.
  function updateEventWith(id: string, update: (event: EventDraft) => EventDraft) {
    updateEvents((events) => events.map((event) => (event.id === id ? update(event) : event)));
  }

  function updateFencers(eventId: string, update: (fencers: FencerDraft[]) => FencerDraft[]) {
    updateEvents((events) =>
      events.map((event) => (event.id === eventId ? { ...event, fencers: update(event.fencers) } : event)),
    );
  }

  function setField(field: TournamentField, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  // Picking a location pre-fills the city label with the geocoder's locality,
  // which the admin is then free to edit — an address in Roxbury Crossing can
  // still be labelled "Boston". Only pre-fills while the label is untouched,
  // so re-picking never overwrites a deliberate one.
  function setLocation(location: DraftLocation | null) {
    setDraft((current) => ({
      ...current,
      location,
      city: current.city.trim() === "" && location ? location.locality : current.city,
    }));
  }

  function setTournamentId(tournamentId: string) {
    setDraft((current) => ({ ...current, tournamentId }));
  }

  function setTournamentSaved(saved: boolean) {
    setDraft((current) => ({ ...current, saved }));
  }

  // Returns the new event's id, so the Add Events page can open it.
  function addEvent() {
    const event = newEventDraft();
    updateEvents((events) => [...events, event]);
    return event.id;
  }

  function removeEvent(id: string) {
    updateEvents((events) => events.filter((event) => event.id !== id));
  }

  function addFencer(eventId: string) {
    updateFencers(eventId, (fencers) => [...fencers, newFencerDraft()]);
  }

  function updateFencer(eventId: string, fencerId: string, patch: Partial<FencerDraft>) {
    updateFencers(eventId, (fencers) =>
      fencers.map((fencer) => (fencer.id === fencerId ? { ...fencer, ...patch, dirty: true } : fencer)),
    );
  }

  function removeFencer(eventId: string, fencerId: string) {
    updateEventWith(eventId, (event) => withoutFencer(event, fencerId));
  }

  function importRows(rows: CompetitorImportRow[]) {
    updateEvents((events) => importFencers(events, rows));
  }

  // Stable, so the form can clear the draft from an unmount effect.
  const clear = useCallback(() => setDraft(EMPTY_TOURNAMENT_DRAFT), [setDraft]);

  // Stable, so the form can run it from a mount effect. Reads the stored draft, not
  // this render's copy, so it works before the draft has loaded into the page.
  const removeBlankEvents = useCallback(
    () => setDraft((current) => ({ ...current, events: current.events.filter((event) => !isBlankEvent(event)) })),
    [setDraft],
  );

  return {
    draft,
    setField,
    setLocation,
    setTournamentId,
    setTournamentSaved,
    addEvent,
    updateEvent,
    updateEventWith,
    removeEvent,
    addFencer,
    updateFencer,
    removeFencer,
    importRows,
    clear,
    removeBlankEvents,
  };
}
