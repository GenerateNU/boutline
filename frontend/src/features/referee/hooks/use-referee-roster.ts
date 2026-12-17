import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { listReferees } from "@/features/referee/services/list-referees";
import type { RefereeAssignment, RefereeFilters, RefereeResponse } from "@/features/referee/types/referee";
import { useInfiniteList } from "@/hooks/use-infinite-list";
import { removeReferee } from "@/features/referee/services/remove-referee";
import { errorMessage } from "@/lib/error-message";

import { assignReferee } from "@/features/referee/services/assign-referee";
import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { findTarget } from "@/features/referee/components/assignment-selects";
import { ConfirmAction } from "@/features/referee/types/confirm-action";
import { AssignmentTarget } from "@/features/referee/types/assignment-target";
import { CONFIRM_LABELS, EMPTY_TARGET } from "@/features/referee/constants";

// Keeps only the parts of the current assignment that can still be picked.
function reassignTarget({ assignment }: RefereeResponse, events: EventPools[]): AssignmentTarget {
  if (!assignment) {
    return EMPTY_TARGET;
  }
  const { event, pool, bout } = findTarget(events, {
    eventId: assignment.event_id,
    poolId: assignment.pool_id ?? "",
    boutId: assignment.bout_id,
  });
  if (!event) {
    return EMPTY_TARGET;
  }
  if (!pool?.open) {
    return { ...EMPTY_TARGET, eventId: event.id };
  }
  const keepBout = bout?.upcoming && !assignment.pool_referee;
  return { eventId: event.id, poolId: pool.id, boutId: keepBout ? bout.id : "" };
}

// What unassigning clears: the whole pool when they referee it, else just their bout.
function heldTarget({ pool_id, pool_referee, bout_id }: RefereeAssignment): Pick<AssignmentTarget, "poolId" | "boutId"> {
  return pool_referee ? { poolId: pool_id ?? "", boutId: "" } : { poolId: pool_id ?? "", boutId: bout_id };
}

interface RefereeRosterOptions {
  tournamentId: string;
  referees: RefereeResponse[];
  total: number;
  pageSize: number;
  filters: RefereeFilters;
  events: EventPools[];
}

export function useRefereeRoster({ tournamentId, referees, total, pageSize, filters, events }: RefereeRosterOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [assigning, setAssigning] = useState<{
    referee: RefereeResponse;
    initial: AssignmentTarget;
    previous: Pick<AssignmentTarget, "poolId" | "boutId"> | null;
  } | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  // Remove and Unassign share one confirmation. Kept after closing, like assigning, so
  // the title doesn't empty while the modal fades out.
  const [confirming, setConfirming] = useState<{ referee: RefereeResponse; action: ConfirmAction } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const editButton = useRef<HTMLButtonElement>(null);
  const { items, ...end } = useInfiniteList(referees, total, async (offset) => {
    const { data } = await listReferees(tournamentId, pageSize, offset, filters);
    return data;
  });

  function openAssign(referee: RefereeResponse) {
    setAssigning({
      referee,
      initial: reassignTarget(referee, events),
      previous: referee.assignment && heldTarget(referee.assignment),
    });
    setAssignOpen(true);
  }

  function openConfirm(referee: RefereeResponse, action: ConfirmAction) {
    setConfirming({ referee, action });
    setConfirmOpen(true);
  }

  // Removing takes them off the tournament's staff; unassigning only off what they hold.
  function runConfirmed({ referee, action }: { referee: RefereeResponse; action: ConfirmAction }) {
    if (action === "unassign" && referee.assignment) {
      return assignReferee("", heldTarget(referee.assignment));
    }
    return removeReferee(tournamentId, referee.user_id);
  }

  function handleConfirm() {
    if (!confirming) {
      return;
    }
    const name = `${confirming.referee.first_name} ${confirming.referee.last_name}`;
    startTransition(async () => {
      try {
        await runConfirmed(confirming);
        router.refresh();
        toast({ description: `${CONFIRM_LABELS[confirming.action]} ${name}` });
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
      setConfirmOpen(false);
    });
  }

  return {
    editing,
    toggleEditing: () => setEditing(!editing),
    addOpen,
    setAddOpen,
    assigning,
    assignOpen,
    setAssignOpen,
    confirming,
    confirmOpen,
    setConfirmOpen,
    pending,
    editButton,
    items,
    end,
    openAssign,
    openConfirm,
    handleConfirm,
  };
}
