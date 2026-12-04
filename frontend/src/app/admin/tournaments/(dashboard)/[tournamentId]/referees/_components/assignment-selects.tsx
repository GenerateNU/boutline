import { SelectField } from "@/components/primitives/select-field";

import type { EventPools, HeldBy } from "../_services/get-tournament-pools";

export interface AssignmentTarget {
  eventId: string;
  poolId: string;
  boutId: string;
}

export const EMPTY_TARGET: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };

// The event, pool and bout a target names, each only if it sits under the one above it, and
// who referees it now: the bout's referee, or the pool's when no bout is picked.
export function findTarget(events: EventPools[], { eventId, poolId, boutId }: AssignmentTarget) {
  const event = events.find(({ id }) => id === eventId);
  const pool = event?.pools.find(({ id }) => id === poolId);
  const bout = pool?.bouts.find(({ id }) => id === boutId);
  const referee = (bout ? bout.referee : pool?.referee) ?? null;
  return { event, pool, bout, referee };
}

function heldLabel({ label, referee }: { label: string; referee: HeldBy | null }) {
  return referee ? `${label} · ${referee.name}` : label;
}

interface AssignmentSelectsProps {
  events: EventPools[];
  // An empty id is unset.
  value: AssignmentTarget;
  onChange: (next: AssignmentTarget) => void;
  // Offer only what can still take a referee: open pools and upcoming bouts.
  assignable: boolean;
  // The Assign modal's short labels, or the Figma's longer ones in the sheets.
  wording: keyof typeof WORDINGS;
  invalidPool?: boolean;
}

const WORDINGS = {
  modal: {
    labels: { event: "Event", pool: "Pool", bout: "Bout" },
    placeholders: { event: "Select an event", pool: "Select a pool", bout: "Select a bout" },
  },
  sheet: {
    labels: { event: "Event Name", pool: "Pool Number", bout: "Bout Number" },
    placeholders: { event: "Select an option", pool: "Select a pool", bout: "Select a bout" },
  },
};

export function AssignmentSelects({
  events,
  value,
  onChange,
  assignable,
  wording,
  invalidPool,
}: AssignmentSelectsProps) {
  const { labels, placeholders } = WORDINGS[wording];
  const { event, pool } = findTarget(events, value);
  const pools = event?.pools ?? [];
  const bouts = pool?.bouts ?? [];

  return (
    <>
      <SelectField
        label={labels.event}
        placeholder={placeholders.event}
        options={events.map(({ id, name }) => ({ value: id, label: name }))}
        value={value.eventId}
        onValueChange={(eventId) => onChange({ eventId, poolId: "", boutId: "" })}
      />
      <SelectField
        label={labels.pool}
        placeholder={placeholders.pool}
        options={pools.filter((pool) => !assignable || pool.open).map((pool) => ({ value: pool.id, label: heldLabel(pool) }))}
        value={value.poolId}
        onValueChange={(poolId) => onChange({ ...value, poolId, boutId: "" })}
        disabled={!value.eventId}
        aria-invalid={invalidPool}
      />
      <SelectField
        label={labels.bout}
        placeholder={placeholders.bout}
        options={bouts.filter((bout) => !assignable || bout.upcoming).map((bout) => ({ value: bout.id, label: heldLabel(bout) }))}
        value={value.boutId}
        onValueChange={(boutId) => onChange({ ...value, boutId })}
        disabled={!value.poolId}
      />
    </>
  );
}
