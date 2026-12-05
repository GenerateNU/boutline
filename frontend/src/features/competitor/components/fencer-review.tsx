"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Section } from "@/components/primitives/section";
import { useToast } from "@/components/primitives/toast";
import { FencerDraftCard } from "@/features/competitor/components/fencer-draft-card";
import { fencerCreateBody, fencerProblems, type EventOption, type FencerDraft } from "@/features/competitor/lib/fencer-draft";
import { createCompetitors, type CompetitorCreateBatchResult } from "@/features/competitor/services/createCompetitors";
import { listRegisteredFencers, type FencerImport } from "@/features/competitor/services/readFencerImport";
import { pluralize } from "@/lib/pluralize";
import { errorMessage } from "@/utils/error-message";

interface FencerReviewProps {
  tournamentId: string;
  fencerImport: FencerImport;
  events: EventOption[];
  fixedEvent?: EventOption;
  onSavingChange: (saving: boolean) => void;
  onBack: () => void;
  onDone: () => void;
}

interface FencerCardsProps {
  fencers: FencerDraft[];
  problems: Map<string, string[]>;
  events?: EventOption[];
  disabled: boolean;
  onChange: (id: string, patch: Partial<FencerDraft>) => void;
  onRemove: (id: string) => void;
}

function FencerCards({ fencers, problems, events, disabled, onChange, onRemove }: FencerCardsProps) {
  return (
    <ul className="flex flex-col gap-3">
      {fencers.map((fencer) => (
        <FencerDraftCard
          key={fencer.id}
          fencer={fencer}
          problems={problems.get(fencer.id) ?? []}
          events={events}
          disabled={disabled}
          onChange={(patch) => onChange(fencer.id, patch)}
          onRemove={() => onRemove(fencer.id)}
        />
      ))}
    </ul>
  );
}

function FencerReview({ tournamentId, fencerImport, events, fixedEvent, onSavingChange, onBack, onDone }: FencerReviewProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [drafts, setDrafts] = useState(fencerImport.drafts);
  const [registered, setRegistered] = useState(fencerImport.registered);
  const [saving, setSaving] = useState(false);
  // Set when a save failed without a response, so it may have gone through.
  const [unconfirmed, setUnconfirmed] = useState(false);

  const problems = fencerProblems(drafts, events, registered);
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
    let result: CompetitorCreateBatchResult;
    try {
      result = await createCompetitors(tournamentId, sent.map(fencerCreateBody));
    } catch (err) {
      setUnconfirmed(true);
      setBusy(false);
      toast({ description: `Couldn't confirm the fencers were added: ${errorMessage(err)}` });
      return;
    }
    const failed = new Map(result.failed.map(({ index, message }) => [sent[index].id, message]));
    const addedCount = sent.length - failed.size;
    const remaining = drafts.filter(({ id }) => failed.has(id)).map((draft) => ({ ...draft, error: failed.get(draft.id) }));
    setDrafts(remaining);
    setBusy(false);

    if (addedCount > 0) {
      router.refresh();
    }
    const skippedNote = skipped > 0 ? ` Skipped ${skipped} ${pluralize(skipped, "row")}.` : "";
    const failedNote = failed.size > 0 ? ` ${failed.size} couldn't be added.` : "";
    toast({ description: `Added ${addedCount} ${pluralize(addedCount, "fencer")}.${skippedNote}${failedNote}` });
    if (remaining.length === 0) {
      onDone();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-neutral-secondary">
        {drafts.length} {pluralize(drafts.length, "fencer")} &middot; {eventCount}{" "}
        {pluralize(eventCount, "event")} &middot; {skipped} {pluralize(skipped, "row")} skipped
      </p>
      {groups.map(({ event, fencers }) => (
        <Section key={event.id} title={event.name}>
          <FencerCards
            fencers={fencers}
            problems={problems}
            events={fixedEvent ? undefined : events}
            disabled={saving}
            onChange={updateDraft}
            onRemove={(id) => setDrafts(drafts.filter((draft) => draft.id !== id))}
          />
        </Section>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="tonal" disabled={saving} onClick={onBack}>
          Back
        </Button>
        {unconfirmed ? (
          <Button type="button" disabled={saving} onClick={checkWhatWasAdded}>
            {saving ? "Checking…" : "Check what was added"}
          </Button>
        ) : (
          <Button type="button" disabled={saving || drafts.length === 0 || problems.size > 0} onClick={handleAdd}>
            {saving ? "Adding…" : `Add ${drafts.length} ${pluralize(drafts.length, "fencer")}`}
          </Button>
        )}
      </div>
    </div>
  );
}

export { FencerReview };
