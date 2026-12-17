import { useRouter } from "next/navigation";
import { useState } from "react";

import { useToast } from "@/components/primitives/toast";
import { fencerCreateBody, fencerProblems, type EventOption, type FencerDraft } from "@/features/competitor/lib/fencer-draft";
import { createCompetitors } from "@/features/competitor/services/create-competitors";
import { listRegisteredFencers, type FencerImport } from "@/features/competitor/services/read-fencer-import";
import { pluralize } from "@/lib/pluralize";
import { errorMessage } from "@/lib/error-message";

interface FencerReviewOptions {
  tournamentId: string;
  fencerImport: FencerImport;
  events: EventOption[];
  fixedEvent?: EventOption;
  onSavingChange: (saving: boolean) => void;
  onDone: () => void;
}

export function useFencerReview({ tournamentId, fencerImport, events, fixedEvent, onSavingChange, onDone }: FencerReviewOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [drafts, setDrafts] = useState(fencerImport.drafts);
  const [registered, setRegistered] = useState(fencerImport.registered);
  const [saving, setSaving] = useState(false);
  // Set when a save failed without a response, so it may have gone through.
  const [unconfirmed, setUnconfirmed] = useState(false);

  const problems = fencerProblems(drafts, events, registered, fixedEvent);
  const groups = [...events, { id: "", name: "No matching event" }]
    .map((event) => ({ event, fencers: drafts.filter(({ eventId }) => eventId === event.id) }))
    .filter(({ fencers }) => fencers.length > 0);
  const eventCount = groups.filter(({ event }) => event.id !== "").length;
  const { skipped } = fencerImport;

  function updateDraft(id: string, patch: Partial<FencerDraft>) {
    setDrafts((current) => current.map((draft) => (draft.id === id ? { ...draft, ...patch, error: undefined } : draft)));
  }

  function setBusy(busy: boolean) {
    setSaving(busy);
    onSavingChange(busy);
  }

  // Re-reads the events so anything the unconfirmed save added gets flagged, not sent twice.
  async function checkWhatWasAdded() {
    setBusy(true);
    try {
      setRegistered(await listRegisteredFencers(tournamentId, drafts));
      setUnconfirmed(false);
      router.refresh();
    } catch (err) {
      toast({ description: `Couldn't check the events: ${errorMessage(err)}` });
    }
    setBusy(false);
  }

  async function handleAdd() {
    setBusy(true);
    const sent = groups.flatMap(({ fencers }) => fencers);
    try {
      const result = await createCompetitors(tournamentId, sent.map(fencerCreateBody));
      const failed = new Map(result.failed.map(({ index, message }) => [sent[index].id, message]));
      const addedCount = sent.length - failed.size;
      const remaining = drafts
        .filter(({ id }) => failed.has(id))
        .map((draft) => ({ ...draft, error: failed.get(draft.id) }));
      setDrafts(remaining);

      if (addedCount > 0) {
        router.refresh();
      }
      const skippedNote = skipped > 0 ? ` Skipped ${skipped} ${pluralize(skipped, "row")}.` : "";
      const failedNote = failed.size > 0 ? ` ${failed.size} couldn't be added.` : "";
      toast({ description: `Added ${addedCount} ${pluralize(addedCount, "fencer")}.${skippedNote}${failedNote}` });
      if (remaining.length === 0) {
        onDone();
      }
    } catch (err) {
      setUnconfirmed(true);
      toast({ description: `Couldn't confirm the fencers were added: ${errorMessage(err)}` });
    }
    setBusy(false);
  }

  return { drafts, setDrafts, saving, unconfirmed, problems, groups, eventCount, skipped, updateDraft, checkWhatWasAdded, handleAdd };
}
