"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { useToast } from "@/components/primitives/toast";
import { REQUEST_TIMEOUT_MESSAGE } from "@/services/request-timeout-error";
import { errorMessage } from "@/lib/error-message";

import type { EventPools } from "@/services/referee/get-tournament-pools";
import { moveReferee } from "@/services/referee/move-referee";
import type { AssignmentTarget } from "@/types/referee";

import { AssignmentSelects, findTarget, holderOf, replaceMessage } from "./assignment-selects";

interface AssignRefereeModalProps {
  tournamentId: string;
  refereeId: string;
  refereeName: string;
  events: EventPools[];
  initial: AssignmentTarget;
  // What a Reassign moves them off; null for Assign.
  previous: Pick<AssignmentTarget, "poolId" | "boutId"> | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: React.RefObject<HTMLElement | null>;
}

function AssignRefereeModal({
  tournamentId,
  refereeId,
  refereeName,
  events,
  initial,
  previous,
  open,
  onOpenChange,
  returnFocusTo,
}: AssignRefereeModalProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [target, setTarget] = useState(initial);
  const [missing, setMissing] = useState(false);
  // Who the first submit warned about; if the holder changes, the next submit warns again.
  const [warned, setWarned] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [wasOpen, setWasOpen] = useState(open);

  // `initial` can change while closed, so reseed on every open.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTarget(initial);
    }
  }

  const timedOut = error === REQUEST_TIMEOUT_MESSAGE;
  const holder = holderOf(events, target, refereeId);
  const warning = holder !== null && warned === holder.id;

  function handleOpenChange(next: boolean) {
    setTarget(initial);
    setMissing(false);
    setWarned(null);
    setError(null);
    onOpenChange(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target.eventId || !target.poolId) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setError(null);

    if (holder && !warning) {
      setWarned(holder.id);
      return;
    }
    const { pool, bout } = findTarget(events, target);
    const destination = [pool?.label, bout?.label].filter(Boolean).join(" · ");
    const moving = previous !== null && (previous.poolId !== target.poolId || previous.boutId !== target.boutId);

    startTransition(async () => {
      try {
        await moveReferee(tournamentId, refereeId, moving ? previous : null, target);
        router.refresh();
        toast({ description: `Assigned ${refereeName} to ${destination}` });
        handleOpenChange(false);
      } catch (err) {
        setError(errorMessage(err));
      }
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !pending && handleOpenChange(next)}
      title="Assign Referee"
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        returnFocusTo.current?.focus();
      }}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AssignmentSelects
          events={events}
          value={target}
          onChange={setTarget}
          assignable
          wording="modal"
          invalidPool={missing}
        />
        {missing && (
          <p role="alert" className="text-sm text-red-dark">
            Pick an event and a pool.
          </p>
        )}
        {warning && (
          <p role="alert" className="text-sm text-red-dark">
            {replaceMessage(holder, "Confirm edits", refereeName)}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-dark">
            {error}
          </p>
        )}
        <ModalFooter>
          <Button type="submit" disabled={pending}>
            {timedOut ? "Retry" : "Confirm edits"}
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

export { AssignRefereeModal };
