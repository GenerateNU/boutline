import { SelectField } from "@/components/primitives/select-field";

import type { EventPools, HeldBy } from "../_services/get-tournament-pools";

export interface AssignmentTarget {
  eventId: string;
  poolId: string;
  boutId: string;
}

export const EMPTY_TARGET: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };

// The event, pool and bout a target names, each only if it sits under the one above it.
export function findTarget(events: EventPools[], { eventId, poolId, boutId }: AssignmentTarget) {
  const event = events.find(({ id }) => id === eventId);
  const pool = event?.pools.find(({ id }) => id === poolId);
  const bout = pool?.bouts.find(({ id }) => id === boutId);
  return { event, pool, bout };
}

// Everyone but the assignee that assigning the target would replace: a bout's referee, or for a
// pool its own and its upcoming bouts', since a pool assignment covers those bouts too.
export function holdersOf(events: EventPools[], target: AssignmentTarget, assignee: string): HeldBy[] {
  const { pool, bout } = findTarget(events, target);
  const upcoming = (pool?.bouts ?? []).filter((option) => option.upcoming);
  const held = bout ? [bout.referee] : [pool?.referee, ...upcoming.map((option) => option.referee)];
  const holders = new Map<string, HeldBy>();
  for (const referee of held) {
    if (referee && referee.id !== assignee) {
      holders.set(referee.id, referee);
    }
  }
  return [...holders.values()];
}

export function replaceMessage(holders: HeldBy[], button: string, replacement: string) {
  const names = new Intl.ListFormat("en").format(holders.map(({ name }) => name));
  const verb = holders.length === 1 ? "referees" : "referee";
  return `${names} already ${verb} this. Press ${button} again to replace them with ${replacement}.`;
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
