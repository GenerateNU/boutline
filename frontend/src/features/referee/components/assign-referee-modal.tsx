"use client";

import { Button } from "@/components/primitives/button";
import { Modal, ModalFooter } from "@/components/primitives/modal";

import { useAssignReferee } from "@/features/referee/hooks/use-assign-referee";
import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { AssignmentSelects, replaceMessage } from "./assignment-selects";
import { AssignmentTarget } from "@/features/referee/types/assignment-target";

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
  const { target, setTarget, missing, holder, warning, error, timedOut, pending, handleOpenChange, handleSubmit } =
    useAssignReferee({
      tournamentId,
      refereeId,
      refereeName,
      events,
      initial,
      previous,
      open,
      onOpenChange,
    });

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
        {holder && warning && (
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
