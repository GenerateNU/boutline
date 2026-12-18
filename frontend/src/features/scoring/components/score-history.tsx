import { cn } from "cn";

import { Text } from "@/components/primitives/text";
import { HISTORY_KIND_LABELS } from "@/features/scoring/lib/scoring-history";
import { formatTime } from "@/lib/format-time";

import { HistoryRow } from "../types/history-row";

interface ScoreHistoryProps {
  rows: HistoryRow[];
  meta?: React.ReactNode;
  nameOf: (competitorId: string) => string;
}

export function ScoreHistory({ rows, nameOf, meta }: ScoreHistoryProps) {
  return (
    <section className="flex flex-col gap-3 rounded-[12px] border border-outline bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <Text as="h2" variant="subtitle" className="uppercase">
          Score history
        </Text>
        {meta}
      </div>
      {rows.length === 0 ? (
        <Text variant="muted">Nothing recorded yet.</Text>
      ) : (
        <ol aria-label="Score history" className="flex flex-col divide-y divide-outline text-sm text-obsidian">
          {rows.map(({ key, kind, fencerId, recordedAt, scores, revoked }) => (
            <li key={key} className="flex items-center justify-between gap-4 py-2">
              <p className="shrink-0 text-xs text-neutral-secondary tabular-nums">{formatTime(recordedAt)}</p>
              <p className={cn("min-w-0 flex-1 truncate", revoked && "text-neutral-secondary line-through")}>
                {HISTORY_KIND_LABELS[kind]}
                {fencerId !== null && <span className="font-medium uppercase"> {nameOf(fencerId)}</span>}
              </p>
              {scores !== null && (
                <p className={cn("shrink-0 font-semibold tabular-nums", revoked && "text-neutral-secondary")}>
                  {scores[0]} - {scores[1]}
                </p>
              )}
              {revoked && <p className="shrink-0 text-xs text-neutral-secondary">Revoked</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
