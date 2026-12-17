"use client";

import ChevronRightOutlined from "@mui/icons-material/ChevronRightOutlined";
import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Checkbox } from "@/components/primitives/checkbox";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { RatingBadge } from "@/components/primitives/rating-badge";
import { SelectionBar } from "@/components/primitives/selection-bar";
import { StatusBadge } from "@/components/primitives/status-badge";
import { competitorName } from "@/features/competitor/lib/competitor-name";
import { ratingLabel } from "@/features/competitor/lib/rating-label";
import { type CompetitorQuery } from "@/features/competitor/services/list-competitors";
import type { Competitor } from "@/features/competitor/types/competitor";

import { useFencerCheckIn } from "@/features/competitor/hooks/use-fencer-check-in";

interface FencerCheckInListProps {
  competitors: Competitor[];
  // Across every page, as the server counted them.
  total: number;
  checkedInTotal: number;
  pageSize: number;
  // The first page's filters, which every later page keeps.
  query: CompetitorQuery;
  editing: boolean;
}

interface FencerRowProps {
  competitor: Competitor;
  tournamentId: string;
  editing: boolean;
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
}

function FencerRow({ competitor, tournamentId, editing, selected, onSelectedChange }: FencerRowProps) {
  const { id, eventId, rating, ratingYear, team, checkedInAt } = competitor;
  const name = competitorName(competitor);
  const content = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-obsidian uppercase">{name}</p>
          <RatingBadge tone="subtle">{ratingLabel(rating, ratingYear)}</RatingBadge>
        </div>
        <div className="flex min-w-0 items-center gap-0.5 text-neutral-secondary @3xl:hidden">
          <p className="truncate text-xs uppercase">{team || "No club"}</p>
          <ChevronRightOutlined aria-hidden className="size-4 shrink-0" />
        </div>
      </div>
      {/* Wide list: club column, chevron last */}
      <p className="hidden min-w-0 flex-1 truncate text-xs text-neutral-secondary uppercase @3xl:block">
        {team || "No club"}
      </p>
      <StatusBadge status={checkedInAt === null ? "absent" : "present"} />
      <ChevronRightOutlined aria-hidden className="hidden size-4 shrink-0 text-neutral-secondary @3xl:block" />
    </>
  );

  if (editing) {
    return (
      <li className="flex items-center gap-3 py-3">
        <Checkbox
          checked={selected}
          aria-label={`Select ${name}`}
          onCheckedChange={(checked) => onSelectedChange(checked === true)}
        />
        {content}
      </li>
    );
  }

  return (
    <li>
      <Link
        href={`/tournaments/${encodeURIComponent(tournamentId)}/events/${encodeURIComponent(eventId)}/fencers/${encodeURIComponent(id)}`}
        className="flex items-center gap-3 py-3"
      >
        {content}
      </Link>
    </li>
  );
}

function FencerCheckInList({ competitors, total, checkedInTotal, pageSize, query, editing }: FencerCheckInListProps) {
  const {
    rows,
    end,
    selected,
    clearSelected,
    chosen,
    confirmingRemove,
    setConfirmingRemove,
    pending,
    selectFencer,
    checkInSelected,
    removeSelected,
  } = useFencerCheckIn({ competitors, total, pageSize, query });

  return (
    <>
      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Check in:</h3>
          <p className="text-xs text-neutral-secondary">
            {checkedInTotal}/{total} checked in
          </p>
        </div>
        <ul className="@container divide-y divide-outline border-t border-outline">
          {rows.map((competitor) => (
            <FencerRow
              key={competitor.id}
              competitor={competitor}
              tournamentId={query.tournamentId}
              editing={editing}
              selected={selected.has(competitor.id)}
              onSelectedChange={(on) => selectFencer(competitor.id, on)}
            />
          ))}
        </ul>
        <InfiniteListEnd {...end} endLabel={`All ${rows.length} fencers shown`} />
      </Card>

      {editing && chosen.length > 0 && (
        <SelectionBar count={chosen.length} onClear={clearSelected}>
          <Button type="button" disabled={pending} onClick={() => checkInSelected(true)}>
            Present
          </Button>
          <Button type="button" disabled={pending} onClick={() => checkInSelected(false)}>
            Absent
          </Button>
          <Button type="button" variant="tonal" disabled={pending} onClick={() => setConfirmingRemove(true)}>
            Remove
          </Button>
        </SelectionBar>
      )}

      <ConfirmDeleteModal
        open={confirmingRemove}
        onOpenChange={setConfirmingRemove}
        title={chosen.length === 1 ? "Delete Fencer?" : `Delete ${chosen.length} Fencers?`}
        pending={pending}
        onConfirm={removeSelected}
      />
    </>
  );
}

export { FencerCheckInList };
