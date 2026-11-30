"use client";

import { useState } from "react";

import { Chip } from "@/components/primitives/chip";
import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { FilterSearchField } from "@/components/primitives/filter-search-field";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { Slider } from "@/components/primitives/slider";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { useTournamentFilters } from "@/features/tournament/hooks/use-tournament-filters";
import type { TournamentStatus } from "@/features/tournament/types/tournament";
import { useFilterSearch } from "@/lib/hooks/use-filter-search";
import { apiRequest } from "@/services/api-request";
import type { TeamListResult } from "@/types/competitor";

const MAX_DISTANCE = 100;
const STATUS_ORDER: TournamentStatus[] = ["ended", "active", "pending"];

const CLUB_RESULT_LIMIT = 10;

function FilterSheet() {
  const { searchParams, setFilters } = useTournamentFilters();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const clubField = useFilterSearch(async (term) => {
    const query = new URLSearchParams({ limit: String(CLUB_RESULT_LIMIT), q: term });
    const result = await apiRequest<TeamListResult>(`/clubs?${query}`);
    return result.data.map(({ name }) => ({ value: name, label: name }));
  });

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setStatus(searchParams.get("status") ?? "");
          clubField.reset(searchParams.get("club") ?? "");
        }
        setOpen(next);
      }}
      triggerLabel="Filter tournaments"
      description="Narrow the tournament list"
      submitLabel="Show Tournaments"
      onReset={() => {
        setStatus("");
        clubField.reset();
      }}
      onSubmit={() => {
        setFilters({
          status,
          club: clubField.submitValue(),
        });
        setOpen(false);
      }}
    >
      {/* Picking a suggestion empties its search box, so the picks show here until submitted. */}
      {clubField.value && (
        <div className="flex flex-wrap gap-2">
          <Chip onDismiss={() => clubField.reset()} dismissLabel={`Remove ${clubField.value}`}>
            {clubField.value}
          </Chip>
        </div>
      )}

      <FilterSearchField
        label="Club"
        value={clubField.query}
        onChange={(event) => clubField.change(event.target.value)}
        suggestions={clubField.suggestions}
        failed={clubField.failed}
        loading={clubField.loading}
        selected={clubField.value}
        onPick={clubField.pick}
        onCommitText={clubField.commitText}
        maxLength={120}
        noun="clubs"
      />

      <div className="flex flex-col gap-2">
        <p className="text-sm text-obsidian">Distance</p>
        <div className="px-5 pt-10 pb-2">
          <Slider aria-label="Distance" unit="mi" showValue max={MAX_DISTANCE} defaultValue={[MAX_DISTANCE / 2]} />
        </div>
      </div>

      <ChipGroup label="Tournament Status" value={status} onValueChange={setStatus}>
        {STATUS_ORDER.map((value) => (
          <ChipGroupItem key={value} value={value} className="flex-1">
            {statusLabels[value]}
          </ChipGroupItem>
        ))}
      </ChipGroup>
    </FilterSheetDialog>
  );
}

export { FilterSheet };
