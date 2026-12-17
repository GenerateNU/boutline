"use client";

import { Modal } from "@/components/primitives/modal";
import { Skeleton } from "@/components/primitives/skeleton";
import { Text } from "@/components/primitives/text";
import { fencerName } from "@/features/pool/lib/fencer-name";
import type { PoolBoard, PoolBout } from "@/features/pool/types/pool-board";
import { entryFencerId, HISTORY_KIND_LABELS } from "@/features/scoring/lib/scoring-history";
import type { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

import { useBoutAuditLog } from "@/features/bout/hooks/use-bout-audit-log";

interface BoutAuditLogDialogProps {
  bout: PoolBout;
  pool: PoolBoard;
  onOpenChange: (open: boolean) => void;
}

function entryLabel(entry: ScoringHistoryEntry, scorerName: (competitorId: string) => string) {
  const fencerId = entryFencerId(entry);
  const label = HISTORY_KIND_LABELS[entry.kind];
  return fencerId ? `${label} ${scorerName(fencerId)}` : label;
}

export function BoutAuditLogDialog({ bout, pool, onOpenChange }: BoutAuditLogDialogProps) {
  const history = useBoutAuditLog(bout.id);

  function scorerName(competitorId: string) {
    const fencer = pool.fencers.find((f) => f.competitor_id === competitorId);
    return fencer ? fencerName(fencer).toUpperCase() : "UNKNOWN";
  }

  return (
    <Modal open onOpenChange={onOpenChange} title="Audit Log">
      {history.status === "loading" && (
        <div className="flex flex-col gap-2">
          <p role="status" className="sr-only">
            Loading audit log
          </p>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}
      {history.status === "failed" && (
        <p role="alert" className="text-sm text-red-dark">
          {history.message}
        </p>
      )}
      {history.status === "loaded" &&
        (history.entries.length === 0 ? (
          <Text variant="muted">No touches recorded.</Text>
        ) : (
          <ul className="flex max-h-80 flex-col divide-y divide-outline overflow-y-auto">
            {history.entries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                <div className="flex flex-col">
                  <Text variant="caption">{new Date(entry.created_at).toLocaleTimeString("en-US")}</Text>
                  <Text>{entryLabel(entry, scorerName)}</Text>
                  {entry.revoked_at && <p className="text-xs text-neutral-muted">Revoked</p>}
                </div>
                <Text variant="subtitle">
                  {entry.competitor_1_score} - {entry.competitor_2_score}
                </Text>
              </li>
            ))}
          </ul>
        ))}
    </Modal>
  );
}
