"use client";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { Text } from "@/components/primitives/text";

import { useTournamentStatusAction } from "@/features/tournament/hooks/use-tournament-status-action";
import { UnfinishedBouts } from "@/features/tournament/services/get-unfinished-bouts";

const ACTIONS = {
  start: {
    label: "Start Tournament",
    confirmLabel: "Start",
    confirmVariant: "filled",
    description: "It goes live, and pools and bouts can be generated. This can't be undone.",
  },
  complete: {
    label: "Complete Tournament",
    confirmLabel: "Complete",
    confirmVariant: "destructive",
    description: (
      <>
        This <strong className="font-semibold text-obsidian">locks the tournament in for good</strong>. Its settings
        can&apos;t be edited again, and there&apos;s <strong className="font-semibold text-obsidian">no undo</strong>.
      </>
    ),
  },
} as const;

interface TournamentStatusActionProps {
  tournamentId: string;
  action: keyof typeof ACTIONS;
  blockedReason?: string;
  // null when the counts couldn't be loaded.
  unfinishedBouts?: UnfinishedBouts | null;
}

function unfinishedBoutsWarning(unfinishedBouts: UnfinishedBouts | null) {
  if (!unfinishedBouts) {
    return "Couldn't check for unfinished bouts.";
  }
  const { active, upcoming } = unfinishedBouts;
  const parts = [];
  if (active > 0) {
    parts.push(`${active} ${active === 1 ? "bout is" : "bouts are"} still being fenced`);
  }
  if (upcoming > 0) {
    parts.push(`${upcoming} ${upcoming === 1 ? "bout hasn't" : "bouts haven't"} started`);
  }
  return parts.length > 0 ? `${parts.join(" and ")}.` : null;
}

export function TournamentStatusAction({
  tournamentId,
  action,
  blockedReason,
  unfinishedBouts,
}: TournamentStatusActionProps) {
  const { open, pending, timedOut, message, handleOpenChange, handleConfirm } = useTournamentStatusAction(
    tournamentId,
    action,
  );
  const { label, confirmLabel, confirmVariant, description } = ACTIONS[action];
  const warning = unfinishedBouts !== undefined && unfinishedBoutsWarning(unfinishedBouts);

  const modal = (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title={label}
      description={<span className="text-base">{description}</span>}
      trigger={
        <Button className="mt-2 self-start" disabled={Boolean(blockedReason)}>
          {label}
        </Button>
      }
    >
      {warning && <p className="text-base font-semibold text-red-dark">{warning}</p>}
      {message && (
        <p role="alert" className="text-sm text-red-dark">
          {message}
        </p>
      )}
      <ModalFooter>
        <Button type="button" variant="outline" disabled={pending} onClick={() => handleOpenChange(false)}>
          Cancel
        </Button>
        <Button type="button" variant={confirmVariant} disabled={pending} onClick={handleConfirm}>
          {timedOut ? "Retry" : confirmLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );

  if (!blockedReason) {
    return modal;
  }
  return (
    <div className="flex flex-col gap-1.5">
      {modal}
      <Text variant="caption">{blockedReason}</Text>
    </div>
  );
}
