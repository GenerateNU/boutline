"use client";

import { Button } from "@/components/primitives/button";
import { Section } from "@/components/primitives/section";
import { FencerDraftCard } from "@/features/competitor/components/fencer-draft-card";
import { useFencerReview } from "@/features/competitor/hooks/use-fencer-review";
import type { EventOption, FencerDraft } from "@/features/competitor/lib/fencer-draft";
import type { FencerImport } from "@/features/competitor/services/read-fencer-import";
import { pluralize } from "@/lib/pluralize";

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
  const {
    drafts,
    setDrafts,
    saving,
    unconfirmed,
    problems,
    groups,
    eventCount,
    skipped,
    updateDraft,
    checkWhatWasAdded,
    handleAdd,
  } = useFencerReview({ tournamentId, fencerImport, events, fixedEvent, onSavingChange, onDone });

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
