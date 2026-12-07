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

import { updateTournamentStatus } from "../_services/update-tournament-status";

const ACTIONS = {
  start: {
    label: "Start Tournament",
    description: "It goes live, and pools and bouts can be generated. This can't be undone.",
  },
  complete: {
    label: "Complete Tournament",
    description: "It is marked as completed. This can't be undone.",
  },
};

interface TournamentStatusActionProps {
  tournamentId: string;
  action: keyof typeof ACTIONS;
  blockedReason?: string;
}

export function TournamentStatusAction({ tournamentId, action, blockedReason }: TournamentStatusActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [pending, startTransition] = useTransition();
  const { label, description } = ACTIONS[action];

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

  const modal = (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title={label}
      description={description}
      trigger={
        <Button className="self-start" disabled={Boolean(blockedReason)}>
          {label}
        </Button>
      }
    >
      {message && (
        <p role="alert" className="text-sm text-red-dark">
          {message}
        </p>
      )}
      <ModalFooter>
        <Button type="button" variant="outline" disabled={pending} onClick={() => handleOpenChange(false)}>
          Cancel
        </Button>
        <Button type="button" disabled={pending} onClick={handleConfirm}>
          {timedOut ? "Retry" : label}
        </Button>
      </ModalFooter>
    </Modal>
  );

  if (!blockedReason) {
    return modal;
  }
  return (
    <div className="flex flex-col gap-1">
      {modal}
      <Text variant="caption">{blockedReason}</Text>
    </div>
  );
}
