"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { ApiError } from "@/services/api-request";
import { REQUEST_TIMEOUT_MESSAGE, RequestTimeoutError } from "@/services/request-timeout-error";
import { errorMessage } from "@/utils/error-message";

import { UnfinishedBouts } from "../_services/get-unfinished-bouts";
import { updateTournamentStatus } from "../_services/update-tournament-status";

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
  unfinishedBouts?: UnfinishedBouts;
}

function unfinishedBoutsWarning({ active, upcoming }: UnfinishedBouts) {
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
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [pending, startTransition] = useTransition();
  const { label, confirmLabel, confirmVariant, description } = ACTIONS[action];

  function handleOpenChange(next: boolean) {
    if (pending) {
      return;
    }
    // A timed-out try may have gone through.
    if (!next && timedOut) {
      router.refresh();
    }
    setOpen(next);
    setError(null);
    setTimedOut(false);
  }

  function handleConfirm() {
    setError(null);
    setTimedOut(false);
    startTransition(async () => {
      try {
        await updateTournamentStatus(tournamentId, action);
        setOpen(false);
        router.refresh();
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          toast({ description: errorMessage(err) });
          router.refresh();
        } else if (err instanceof RequestTimeoutError) {
          setTimedOut(true);
        } else {
          setError(errorMessage(err));
        }
      }
    });
  }

  const message = timedOut ? REQUEST_TIMEOUT_MESSAGE : error;
  const warning = unfinishedBouts && unfinishedBoutsWarning(unfinishedBouts);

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
