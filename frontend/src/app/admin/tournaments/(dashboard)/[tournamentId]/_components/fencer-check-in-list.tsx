"use client";

import ChevronRightOutlined from "@mui/icons-material/ChevronRightOutlined";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Checkbox } from "@/components/primitives/checkbox";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { RatingBadge } from "@/components/primitives/rating-badge";
import { SelectionBar } from "@/components/primitives/selection-bar";
import { StatusBadge } from "@/components/primitives/status-badge";
import { useToast } from "@/components/primitives/toast";
import { ratingLabel } from "@/features/competitor/lib/rating-label";
import { deleteCompetitor } from "@/features/competitor/services/deleteCompetitor";
import { listCompetitors, type CompetitorQuery } from "@/features/competitor/services/listCompetitors";
import { setCheckedIn } from "@/features/competitor/services/setCheckedIn";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import { pluralize } from "@/lib/pluralize";
import type { Competitor } from "@/types/competitor";
import { errorMessage } from "@/utils/error-message";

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

function fullName({ firstName, lastName }: Competitor) {
  return `${firstName} ${lastName}`;
}

function FencerRow({ competitor, tournamentId, editing, selected, onSelectedChange }: FencerRowProps) {
  const { id, eventId, rating, ratingYear, team, checkedInAt } = competitor;
  const name = fullName(competitor);
  const content = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-obsidian uppercase">{name}</p>
          <RatingBadge tone="subtle">{ratingLabel(rating, ratingYear)}</RatingBadge>
        </div>
        <div className="flex min-w-0 items-center gap-0.5 text-neutral-secondary">
          <p className="truncate text-xs uppercase">{team || "No club"}</p>
          <ChevronRightOutlined aria-hidden className="size-4 shrink-0" />
        </div>
      </div>
      <StatusBadge status={checkedInAt === null ? "absent" : "present"} />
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

  const href = `/tournaments/${encodeURIComponent(tournamentId)}/events/${encodeURIComponent(eventId)}/fencers/${encodeURIComponent(id)}`;
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 py-3">
        {content}
      </Link>
    </li>
  );
}

function FencerCheckInList({ competitors, total, checkedInTotal, pageSize, query, editing }: FencerCheckInListProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [pending, startTransition] = useTransition();
  const { items: rows, ...end } = useInfiniteList(competitors, total, async (offset) => {
    const { data } = await listCompetitors(query, pageSize, offset);
    return data;
  });
  const chosen = rows.filter(({ id }) => selected.has(id));

  function toggle(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  // One request per fencer, in order, so a failure (e.g. a 409 once they have fenced) names only that fencer.
  // The outcome is a toast rather than text under the card, which can be scrolled far out of view.
  function run(done: string, action: (competitor: Competitor) => Promise<unknown>) {
    startTransition(async () => {
      const errors: string[] = [];
      for (const competitor of chosen) {
        try {
          await action(competitor);
        } catch (err) {
          errors.push(`${fullName(competitor)}: ${errorMessage(err)}`);
        }
      }
      const succeeded = chosen.length - errors.length;
      const outcome = succeeded > 0 ? [`${done} ${succeeded} ${pluralize(succeeded, "fencer")}.`] : [];
      if (errors.length > 0) {
        outcome.push(`Couldn't update ${errors.join("; ")}`);
      }
      toast({ description: outcome.join(" ") });
      // Only the fencers this run handled, so any ticked while it ran stay selected.
      const handled = new Set(chosen.map(({ id }) => id));
      setSelected((current) => new Set([...current].filter((id) => !handled.has(id))));
      setConfirmingRemove(false);
      router.refresh();
    });
  }

  return (
    <>
      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Check in:</h3>
          <p className="text-xs text-neutral-secondary">
            {checkedInTotal}/{total} checked in
          </p>
        </div>
        <ul className="divide-y divide-outline border-t border-outline">
          {rows.map((competitor) => (
            <FencerRow
              key={competitor.id}
              competitor={competitor}
              tournamentId={query.tournamentId}
              editing={editing}
              selected={selected.has(competitor.id)}
              onSelectedChange={(on) => toggle(competitor.id, on)}
            />
          ))}
        </ul>
        <InfiniteListEnd {...end} endLabel={`All ${rows.length} fencers shown`} />
      </Card>

      {editing && chosen.length > 0 && (
        <SelectionBar count={chosen.length} onClear={() => setSelected(new Set())}>
          <Button type="button" disabled={pending} onClick={() => run("Marked present", ({ id }) => setCheckedIn(id, true))}>
            Present
          </Button>
          <Button type="button" disabled={pending} onClick={() => run("Marked absent", ({ id }) => setCheckedIn(id, false))}>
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
        onConfirm={() => run("Removed", ({ id }) => deleteCompetitor(id))}
      />
    </>
  );
}

export { FencerCheckInList };
