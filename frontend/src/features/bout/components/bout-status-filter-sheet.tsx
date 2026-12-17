"use client";

import { ChipGroup, ChipGroupItem } from "@/components/primitives/chip-group";
import { FilterSheetDialog } from "@/components/primitives/filter-sheet-dialog";
import { poolStatusLabels } from "@/features/pool/lib/pool-status-labels";
import type { PoolStatus } from "@/features/pool/types/pool-board";

import { useBoutStatusFilter } from "@/features/bout/hooks/use-bout-status-filter";

interface BoutStatusFilterSheetProps {
  statuses: PoolStatus[];
  onApply: (statuses: PoolStatus[]) => void;
}

export function BoutStatusFilterSheet({ statuses, onApply }: BoutStatusFilterSheetProps) {
  const { open, draft, setDraft, active, handleOpenChange, handleReset, handleSubmit } = useBoutStatusFilter(
    statuses,
    onApply,
  );

  return (
    <FilterSheetDialog
      open={open}
      onOpenChange={handleOpenChange}
      triggerLabel={active ? "Filter bouts (filters applied)" : "Filter bouts"}
      triggerActive={active}
      description="Narrow the bout list"
      submitLabel="Show bouts"
      onReset={handleReset}
      onSubmit={handleSubmit}
    >
      <ChipGroup
        label="Bout Status"
        value={draft[0] ?? "all"}
        // Radix reports "" when the chosen chip is clicked again; keep the current choice.
        onValueChange={(value) => value && setDraft(value === "all" ? [] : [value as PoolStatus])}
      >
        <ChipGroupItem value="all" className="flex-1">
          All
        </ChipGroupItem>
        {Object.entries(poolStatusLabels).map(([value, label]) => (
          <ChipGroupItem key={value} value={value} className="flex-1">
            {label}
          </ChipGroupItem>
        ))}
      </ChipGroup>
    </FilterSheetDialog>
  );
}
