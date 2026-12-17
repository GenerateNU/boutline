"use client";

import { MockCountry } from "@/features/competitor/components/mock-country";
import { Button } from "@/components/primitives/button";
import { Checkbox } from "@/components/primitives/checkbox";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { RatingBadge } from "@/components/primitives/rating-badge";
import { SearchBar } from "@/components/primitives/search-bar";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { ratingLabel } from "@/features/competitor/lib/rating-label";

import { usePoolFencerPicker } from "@/features/pool/hooks/use-pool-fencer-picker";
import type { PickedFencer } from "@/features/pool/types/picked-fencer";

const SKELETON_ROWS = 4;

interface PoolFencerPickerProps {
  onOpenChange: (open: boolean) => void;
  tournamentId: string;
  eventId: string;
  excludedIds: string[];
  selected: PickedFencer[];
  onConfirm: (picked: PickedFencer[]) => void;
}

// Mounted only while open, so each opening reloads and restarts from the caller's selection.
function PoolFencerPicker({
  onOpenChange,
  tournamentId,
  eventId,
  excludedIds,
  selected,
  onConfirm,
}: PoolFencerPickerProps) {
  const { competitors, checked, search, setSearch, error, rows, toggle, handleConfirm } = usePoolFencerPicker({
    onOpenChange,
    tournamentId,
    eventId,
    excludedIds,
    selected,
    onConfirm,
  });

  return (
    <Modal open onOpenChange={onOpenChange} title="Add Fencers to Pool">
      <SearchBar
        aria-label="Search fencers"
        placeholder="Search for fencers"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <ul className="-mx-1 flex max-h-96 flex-col gap-3 overflow-y-auto px-1 py-0.5 font-manrope">
        {competitors === null &&
          Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-18 rounded-[12px]" />
          ))}
        {rows.map((competitor) => (
          <li key={competitor.id}>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-outline bg-card py-3.5 pr-3 pl-4 shadow-sm transition-colors hover:bg-blue-lightest">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Text variant="subtitle" className="truncate uppercase">
                  {competitorName(competitor)}
                </Text>
                <Text variant="caption" className="truncate">
                  <MockCountry /> · {competitor.team || "No club"}
                </Text>
              </div>
              <RatingBadge tone="subtle">{ratingLabel(competitor.rating, competitor.ratingYear)}</RatingBadge>
              <Checkbox
                checked={checked.has(competitor.id)}
                onCheckedChange={(on) => toggle(competitor, on === true)}
                aria-label={competitorName(competitor)}
              />
            </label>
          </li>
        ))}
        {competitors !== null && rows.length === 0 && !error && (
          <li>
            <Text variant="muted">No checked-in fencers available.</Text>
          </li>
        )}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-red-dark">
          {error}
        </p>
      )}
      <ModalFooter>
        <Button type="button" onClick={handleConfirm}>
          Confirm edits
        </Button>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export { PoolFencerPicker };
