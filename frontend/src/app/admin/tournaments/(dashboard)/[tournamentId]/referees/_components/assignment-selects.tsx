"use client";

import { SelectField } from "@/components/primitives/select-field";

import type { EventPools } from "../_services/get-tournament-pools";

export interface AssignmentTarget {
  eventId: string;
  poolId: string;
  boutId: string;
}

interface AssignmentSelectsProps {
  events: EventPools[];
  // An empty id is unset.
  value: AssignmentTarget;
  onChange: (next: AssignmentTarget) => void;
  // Offer only what can still take a referee: open pools and upcoming bouts.
  assignable: boolean;
  labels: { event: string; pool: string; bout: string };
  placeholders?: { event: string; pool: string; bout: string };
  invalidPool?: boolean;
}

const DEFAULT_PLACEHOLDERS = { event: "Select an event", pool: "Select a pool", bout: "Select a bout" };

export function AssignmentSelects({
  events,
  value,
  onChange,
  assignable,
  labels,
  placeholders = DEFAULT_PLACEHOLDERS,
  invalidPool,
}: AssignmentSelectsProps) {
  const pools = events.find((event) => event.id === value.eventId)?.pools ?? [];
  const bouts = pools.find((pool) => pool.id === value.poolId)?.bouts ?? [];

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
        options={pools.filter((pool) => !assignable || pool.open).map(({ id, label }) => ({ value: id, label }))}
        value={value.poolId}
        onValueChange={(poolId) => onChange({ ...value, poolId, boutId: "" })}
        disabled={!value.eventId}
        aria-invalid={invalidPool}
      />
      <SelectField
        label={labels.bout}
        placeholder={placeholders.bout}
        options={bouts.filter((bout) => !assignable || bout.upcoming).map(({ id, label }) => ({ value: id, label }))}
        value={value.boutId}
        onValueChange={(boutId) => onChange({ ...value, boutId })}
        disabled={!value.poolId}
      />
    </>
  );
}
