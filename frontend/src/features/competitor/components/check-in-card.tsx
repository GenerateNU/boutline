"use client";

import { useState, useTransition } from "react";

import { Card } from "@/components/primitives/card";
import { Checkbox } from "@/components/primitives/checkbox";
import { StatusBadge } from "@/components/primitives/status-badge";
import { listCompetitors, type CompetitorQuery } from "@/features/competitor/services/listCompetitors";
import { setCheckedIn } from "@/features/competitor/services/setCheckedIn";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import type { Competitor } from "@/types/competitor";

interface CheckInCardProps {
  competitors: Competitor[];
  // Checked-in fencers across every page, as the server counted them.
  checkedInTotal: number;
  // Admins in edit mode get checkboxes; everyone else sees Present / Absent.
  editable: boolean;
  // The card grows with the page and loads the next page of `source` as its end scrolls into view.
  source: CompetitorQuery;
  total: number;
  pageSize: number;
}

interface CheckInRowProps {
  competitor: Competitor;
  checked: boolean;
  editable: boolean;
  pending: boolean;
  onToggle: (competitor: Competitor) => void;
}

function CheckInRow({ competitor, checked, editable, pending, onToggle }: CheckInRowProps) {
  const name = `${competitor.firstName} ${competitor.lastName}`;
  return (
    <li className="flex items-center justify-between py-3 text-sm">
      <span className="uppercase">{name}</span>
      {editable ? (
        <Checkbox
          checked={checked}
          aria-label={`Check in ${name}`}
          disabled={pending}
          onCheckedChange={() => onToggle(competitor)}
        />
      ) : (
        <StatusBadge status={checked ? "present" : "absent"} />
      )}
    </li>
  );
}

export function CheckInCard({
  competitors,
  checkedInTotal,
  editable,
  source,
  total,
  pageSize,
}: CheckInCardProps) {
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [shownCompetitors, setShownCompetitors] = useState(competitors);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    items: rows,
    loading,
    hasMore,
    error: loadError,
    endRef,
  } = useInfiniteList(competitors, total, async (offset) => {
    const { data } = await listCompetitors(source, pageSize, offset);
    return data;
  });

  // Fresh server data (paging, search, a refresh) replaces any local toggles.
  if (shownCompetitors !== competitors) {
    setShownCompetitors(competitors);
    setOverrides({});
  }

  const isCheckedIn = (c: Competitor) => overrides[c.id] ?? c.checkedInAt !== null;
  // The server total, moved by every local toggle that differs from what was loaded.
  const checkedInCount = rows.reduce(
    (count, c) => count + Number(isCheckedIn(c)) - Number(c.checkedInAt !== null),
    checkedInTotal,
  );

  function toggle(competitor: Competitor) {
    const previous = isCheckedIn(competitor);
    setError(null);
    setOverrides((o) => ({ ...o, [competitor.id]: !previous }));
    startTransition(async () => {
      try {
        await setCheckedIn(competitor.id, !previous);
      } catch (err) {
        setOverrides((o) => ({ ...o, [competitor.id]: previous }));
        setError(err instanceof Error ? err.message : "Couldn't update check-in");
      }
    });
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Check in:</h3>
        <span className="text-xs text-muted-foreground">{checkedInCount} checked in</span>
      </div>
      <ul className="divide-y divide-border">
        {rows.map((competitor) => (
          <CheckInRow
            key={competitor.id}
            competitor={competitor}
            checked={isCheckedIn(competitor)}
            editable={editable}
            pending={pending}
            onToggle={toggle}
          />
        ))}
        {loading ? (
          <li className="py-3 text-center text-xs text-muted-foreground">Loading…</li>
        ) : hasMore ? (
          <li ref={endRef} aria-hidden />
        ) : null}
      </ul>
      {error || loadError ? (
        <p role="alert" className="text-sm text-destructive">
          {error ?? loadError}
        </p>
      ) : null}
    </Card>
  );
}
