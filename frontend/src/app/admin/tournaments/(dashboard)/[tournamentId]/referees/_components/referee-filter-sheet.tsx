"use client";

import { useState } from "react";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import type { RefereeResponse, RefereeStatus } from "@/features/referee/types/referee";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";
import { apiRequest } from "@/services/api-request";
import type { ListResponse } from "@/types/list-response";

import type { EventPools } from "../_services/get-tournament-pools";
import { AssignmentSelects, type AssignmentTarget } from "./assignment-selects";

const SUGGESTION_LIMIT = 10;
const NO_TARGET: AssignmentTarget = { eventId: "", poolId: "", boutId: "" };
const STATUS_OPTIONS: { value: RefereeStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "scheduled", label: "Scheduled" },
  { value: "occupied", label: "Occupied" },
];

interface RefereeFilterSheetProps {
  tournamentId: string;
  // Shows the Email filter: admins only, and only while the page's PII flag is on.
  canSearchEmails: boolean;
  events: EventPools[];
}

function RefereeFilterSheet({ tournamentId, canSearchEmails, events }: RefereeFilterSheetProps) {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [target, setTarget] = useState(NO_TARGET);
  const event = events.find(({ id }) => id === target.eventId);
  const pool = event?.pools.find(({ id }) => id === target.poolId);
  const bout = pool?.bouts.find(({ id }) => id === target.boutId);

  async function searchReferees(params: Record<string, string>) {
    const query = new URLSearchParams({ role: "referee", limit: String(SUGGESTION_LIMIT), ...params });
    const { data } = await apiRequest<ListResponse<RefereeResponse>>(
      `/tournaments/${encodeURIComponent(tournamentId)}/users?${query}`,
    );
    return data;
  }

  const refereeField = useFilterSearch(async (term) =>
    (await searchReferees({ q: term })).map(({ first_name, last_name }) => {
      const name = `${first_name} ${last_name}`;
      return { value: name, label: name };
    }),
  );
  const emailField = useFilterSearch(async (term) =>
    (await searchReferees({ email: term })).flatMap(({ email }) => (email ? [{ value: email, label: email }] : [])),
  );

  const activeTags = [
    { name: "Referee", value: refereeField.value, clear: () => refereeField.reset() },
    { name: "Email", value: emailField.value, clear: () => emailField.reset() },
    {
      name: "Status",
      value: STATUS_OPTIONS.find((option) => option.value === status)?.label,
      clear: () => setStatus(""),
    },
    { name: "Event", value: event?.name, clear: () => setTarget(NO_TARGET) },
    { name: "Pool", value: pool?.label, clear: () => setTarget({ ...target, poolId: "", boutId: "" }) },
    { name: "Bout", value: bout?.label, clear: () => setTarget({ ...target, boutId: "" }) },
  ].filter((tag) => tag.value);

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={(next) => {
        // Each open starts from the filters in the URL, so closing without
        // "Show Referees" throws the unsaved picks away.
        if (next) {
          refereeField.reset(searchParams.get("q") ?? "");
          emailField.reset(searchParams.get("email") ?? "");
          setStatus(searchParams.get("status") ?? "");
          setTarget({
            eventId: searchParams.get("event") ?? "",
            poolId: searchParams.get("pool") ?? "",
            boutId: searchParams.get("bout") ?? "",
          });
        }
        setOpen(next);
      }}
      triggerLabel="Filter referees"
      description="Narrow the referee list"
      submitLabel="Show Referees"
      onReset={() => {
        refereeField.reset();
        emailField.reset();
        setStatus("");
        setTarget(NO_TARGET);
      }}
      onSubmit={() => {
        setFilters({
          q: refereeField.submitValue(),
          email: canSearchEmails ? emailField.submitValue() : (searchParams.get("email") ?? undefined),
          status,
          event: target.eventId,
          pool: target.poolId,
          bout: target.boutId,
        });
        setOpen(false);
      }}
    >
      {activeTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeTags.map((tag) => (
            <Chip key={tag.name} onDismiss={tag.clear} dismissLabel={`Remove ${tag.name}: ${tag.value}`}>
              {tag.name}: {tag.value}
            </Chip>
          ))}
        </div>
      )}

      <FilterSearchField
        label="Referee"
        placeholder="Search referees"
        value={refereeField.query}
        onChange={(event) => refereeField.change(event.target.value)}
        suggestions={refereeField.suggestions}
        failed={refereeField.failed}
        loading={refereeField.loading}
        selected={refereeField.value}
        onPick={refereeField.pick}
        onCommitText={refereeField.commitText}
        maxLength={120}
        noun="referees"
      />
      <ChipGroup label="Available Status" value={status} onValueChange={setStatus}>
        <ChipGroupOptions options={STATUS_OPTIONS} />
      </ChipGroup>
      {canSearchEmails && (
        <FilterSearchField
          label="Email"
          placeholder="Search emails"
          value={emailField.query}
          onChange={(event) => emailField.change(event.target.value)}
          suggestions={emailField.suggestions}
          failed={emailField.failed}
          loading={emailField.loading}
          selected={emailField.value}
          onPick={emailField.pick}
          onCommitText={emailField.commitText}
          maxLength={254}
          noun="emails"
        />
      )}
      <AssignmentSelects
        events={events}
        value={target}
        onChange={setTarget}
        assignable={false}
        labels={{ event: "Event Name", pool: "Pool Number", bout: "Bout Number" }}
        placeholders={{ event: "Select an option", pool: "Select a pool", bout: "Select a bout" }}
      />
    </FilterSheetDialog>
  );
}

export { RefereeFilterSheet };
