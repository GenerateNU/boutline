import { useCallback, useMemo } from "react";

import { ACCOUNT_STORAGE_PREFIX } from "@/features/auth/services/account-storage";
import { useSessionStorage } from "@/hooks/use-session-storage";

import { DraftLocation, EventDraft, TournamentDraft } from "@/features/tournament/types/tournament-draft";
import { EMPTY_TOURNAMENT_DRAFT, isBlankEvent, newEventDraft } from "@/features/tournament/lib/tournament-draft-helpers";

// Account-scoped so logging out clears it; "-v2" (2026-12-06) since geocoder changes
const DRAFT_KEY = `${ACCOUNT_STORAGE_PREFIX}tournament-creation-draft-v2`;

export type TournamentField = Exclude<keyof TournamentDraft, "events" | "saved" | "demoFencers" | "tournamentId" | "location">;

// The whole creation form, events included, kept in sessionStorage
// so a reload doesn't lose it. Every change goes through an updater so it
// applies to the latest draft, even after an awaited save.
export function useTournamentDraft() {
  const [stored, setDraft] = useSessionStorage(DRAFT_KEY, EMPTY_TOURNAMENT_DRAFT);
  // Drafts saved before a field existed get its default.
  const draft = useMemo(() => ({ ...EMPTY_TOURNAMENT_DRAFT, ...stored }), [stored]);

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

  function updateDraft(update: (current: TournamentDraft) => TournamentDraft) {
    setDraft(update);
  }

  function setField(field: TournamentField, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function setLocation(location: DraftLocation | null) {
    setDraft((current) => ({ ...current, location }));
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
    updateDraft,
    setField,
    setLocation,
    setTournamentId,
    setTournamentSaved,
    addEvent,
    updateEvent,
    updateEventWith,
    removeEvent,
    clear,
    removeBlankEvents,
  };
}
