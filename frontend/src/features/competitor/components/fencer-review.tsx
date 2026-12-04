"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Section } from "@/components/primitives/section";
import { useToast } from "@/components/primitives/toast";
import { FencerDraftCard } from "@/features/competitor/components/fencer-draft-card";
import { fencerCreateBody, fencerProblems, type EventOption, type FencerDraft } from "@/features/competitor/lib/fencer-draft";
import { createCompetitor } from "@/features/competitor/services/createCompetitor";
import type { FencerImport } from "@/features/competitor/services/readFencerImport";
import { pluralize } from "@/lib/pluralize";
import { errorMessage } from "@/utils/error-message";

const NO_EVENT_TITLE = "No matching event";

interface FencerReviewProps {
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

function FencerReview({ fencerImport, events, fixedEvent, onSavingChange, onBack, onDone }: FencerReviewProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [drafts, setDrafts] = useState(fencerImport.drafts);
  const [saving, setSaving] = useState(false);

  const problems = fencerProblems(drafts, events, fencerImport.registered);
  const groups = [...events, { id: "", name: NO_EVENT_TITLE }]
    .map((event) => ({ event, fencers: drafts.filter(({ eventId }) => eventId === event.id) }))
    .filter(({ fencers }) => fencers.length > 0);
  const eventCount = groups.filter(({ event }) => event.id !== "").length;
  const { skipped } = fencerImport;

  function updateDraft(id: string, patch: Partial<FencerDraft>) {
    setDrafts((current) => current.map((draft) => (draft.id === id ? { ...draft, ...patch, error: undefined } : draft)));
  }

  // One POST per fencer, in order, rather than one transaction: each fencer stands alone, so a
  // partial save is still valid and the failures stay listed to retry. A retry after a lost
  // response can't double-add a fencer with a member number (the backend's per-event unique
  // index answers 409), but one without a member number could be added twice. Left as is.
  async function handleAdd() {
    setSaving(true);
    onSavingChange(true);
    const added = new Set<string>();
    const failed = new Map<string, string>();
    for (const draft of groups.flatMap(({ fencers }) => fencers)) {
      try {
        await createCompetitor(fencerCreateBody(draft));
        added.add(draft.id);
      } catch (err) {
        failed.set(draft.id, errorMessage(err));
      }
    }
    const remaining = drafts
      .filter(({ id }) => !added.has(id))
      .map((draft) => ({ ...draft, error: failed.get(draft.id) }));
    setDrafts(remaining);
    setSaving(false);
    onSavingChange(false);

    if (added.size > 0) {
      router.refresh();
    }
    const skippedNote = skipped > 0 ? ` Skipped ${skipped} ${pluralize(skipped, "row")}.` : "";
    const failedNote = failed.size > 0 ? ` ${failed.size} couldn't be added.` : "";
    toast({ description: `Added ${added.size} ${pluralize(added.size, "fencer")}.${skippedNote}${failedNote}` });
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
        <Button type="button" disabled={saving || drafts.length === 0 || problems.size > 0} onClick={handleAdd}>
          {saving ? "Adding…" : `Add ${drafts.length} ${pluralize(drafts.length, "fencer")}`}
        </Button>
      </div>
    </div>
  );
}

export { FencerReview };
