"use client";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupOptions } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";

import { useRefereeFilter } from "@/features/referee/hooks/use-referee-filter";
import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { AssignmentSelects } from "./assignment-selects";
import { REFEREE_STATUS_OPTIONS } from "@/features/referee/constants";

interface RefereeFilterSheetProps {
  tournamentId: string;
  // Shows the Email filter: admins only, and only while the page's PII flag is on.
  canSearchEmails: boolean;
  events: EventPools[];
}

function RefereeFilterSheet({ tournamentId, canSearchEmails, events }: RefereeFilterSheetProps) {
  const {
    open,
    status,
    setStatus,
    target,
    setTarget,
    refereeField,
    emailField,
    activeTags,
    handleOpenChange,
    handleReset,
    handleSubmit,
  } = useRefereeFilter({ tournamentId, canSearchEmails, events });

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={handleOpenChange}
      triggerLabel="Filter referees"
      description="Narrow the referee list"
      submitLabel="Show Referees"
      onReset={handleReset}
      onSubmit={handleSubmit}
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
        <ChipGroupOptions options={REFEREE_STATUS_OPTIONS} />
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
        wording="sheet"
      />
    </FilterSheetDialog>
  );
}

export { RefereeFilterSheet };
