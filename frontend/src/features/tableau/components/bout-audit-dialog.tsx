"use client";

import { useState } from "react";

import { Button } from "@/components/primitives/button";
import { Modal } from "@/components/primitives/modal";
import { BoutFencerRow } from "@/features/bout/components/bout-fencer-row";
import { BoutInfoGrid } from "@/features/bout/components/bout-info-grid";
import { BOUT_STATUS_LABELS } from "@/features/bout/components/bout-status-label";
import { LiveScoreHistory } from "@/features/scoring/components/live-score-history";

import { competitorName } from "@/features/competitor/lib/competitor-name";
import { TableauBout, TableauFencer } from "@/features/tableau/types/tableau";

interface BoutAuditDialogProps {
  bout: TableauBout;
  roundName: string;
}

function resultOf(bout: TableauBout, fencer: TableauFencer) {
  if (!bout.winnerId) {
    return null;
  }
  return bout.winnerId === fencer.id ? "V" : "D";
}

function BoutAuditDialog({ bout, roundName }: BoutAuditDialogProps) {
  const [open, setOpen] = useState(false);
  const { top, bottom } = bout;
  const title = `${roundName}, bout ${bout.number}`;
  const nameOf = (competitorId: string) => competitorName(competitorId === top.id ? top : bottom);

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={title}
      className="max-h-[90dvh] overflow-y-auto"
      trigger={
        <Button
          type="button"
          variant={null}
          size={null}
          aria-label={`Score history, ${competitorName(top)} vs ${competitorName(bottom)}`}
          className="absolute inset-0 rounded-[inherit] focus-visible:outline-2 focus-visible:outline-blue-vivid"
        />
      }
    >
      <div className="flex flex-col gap-3">
        <BoutFencerRow name={competitorName(top)} team={top.club} score={bout.topScore ?? null} result={resultOf(bout, top)} />
        <BoutFencerRow
          name={competitorName(bottom)}
          team={bottom.club}
          score={bout.bottomScore ?? null}
          result={resultOf(bout, bottom)}
        />
        <BoutInfoGrid
          cells={[
            { label: "Status", value: BOUT_STATUS_LABELS[bout.status] },
            { label: "Round", value: roundName },
            { label: "Strip", value: bout.location ?? "–" },
          ]}
        />
      </div>
      <LiveScoreHistory boutId={bout.id} status={bout.status} nameOf={nameOf} />
    </Modal>
  );
}

export { BoutAuditDialog };
