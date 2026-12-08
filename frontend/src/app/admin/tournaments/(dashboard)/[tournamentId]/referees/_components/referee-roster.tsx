"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { RefereeCard } from "@/features/referee/components/referee-card";
import { listReferees } from "@/features/referee/services/listReferees";
import type { RefereeFilters, RefereeResponse } from "@/features/referee/types/referee";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import type { RefereeAssignment } from "@/features/referee/types/referee";
import { apiRequest } from "@/services/api-request";
import { errorMessage } from "@/utils/error-message";

import { assignReferee } from "../_services/assign-referee";
import type { EventPools } from "../_services/get-tournament-pools";
import { AddRefereeDialog } from "./add-referee-dialog";
import { AssignRefereeModal } from "./assign-referee-modal";
import { type AssignmentTarget, EMPTY_TARGET, findTarget } from "./assignment-selects";

type ConfirmAction = "remove" | "unassign";

function confirmTitle({ first_name, last_name, assignment }: RefereeResponse, action: ConfirmAction) {
  const name = `${first_name} ${last_name}`;
  if (action === "remove") {
    return `Remove ${name}?`;
  }
  return `Unassign ${name} from ${assignment?.event_name ?? "their bout"}?`;
}

// Each action's past tense, for the toast once it's done.
const CONFIRM_LABELS: Record<ConfirmAction, string> = { remove: "Removed", unassign: "Unassigned" };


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

interface RefereeRosterProps {
  tournamentId: string;
  referees: RefereeResponse[];
  total: number;
  pageSize: number;
  // The first page's filters, which every later page keeps.
  filters: RefereeFilters;
  events: EventPools[];
  // Admins add, assign and remove; referees see the same roster read-only.
  canManage: boolean;
  // Shown when there are no rows, e.g. naming the filters that matched nothing.
  emptyMessage: string;
}

function RefereeRoster({
  tournamentId,
  referees,
  total,
  pageSize,
  filters,
  events,
  canManage,
  emptyMessage,
}: RefereeRosterProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [assigning, setAssigning] = useState<{ referee: RefereeResponse; initial: AssignmentTarget } | null>(null);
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
    setAssigning({ referee, initial: reassignTarget(referee, events) });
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
    return apiRequest(
      `/tournaments/${encodeURIComponent(tournamentId)}/users/${encodeURIComponent(referee.user_id)}`,
      { method: "DELETE" },
    );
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

  return (
    <div className="flex flex-col gap-4">
      {canManage && (
        <div className="flex items-center gap-2">
          {!editing && (
            <Button size="sm" fromDisabled onClick={() => setAddOpen(true)}>
              Add Referees
            </Button>
          )}
          <Button ref={editButton} size="sm" variant="outline" fromDisabled onClick={() => setEditing(!editing)}>
            {editing ? "Exit Edit Mode" : "Edit Mode"}
          </Button>
        </div>
      )}
      {items.length === 0 ? (
        <Text variant="muted">{emptyMessage}</Text>
      ) : (
        <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:items-start lg:gap-4">
          {items.map((referee) => (
            <RefereeCard
              key={referee.user_id}
              tournamentId={tournamentId}
              referee={referee}
              editing={editing}
              canManage={canManage}
              onAssign={() => openAssign(referee)}
              onUnassign={() => openConfirm(referee, "unassign")}
              onRemove={() => openConfirm(referee, "remove")}
            />
          ))}
        </ul>
      )}
      <InfiniteListEnd {...end} endLabel={`All ${items.length} referees shown`} />
      {canManage && (
        <AddRefereeDialog
          tournamentId={tournamentId}
          events={events}
          open={addOpen}
          onOpenChange={setAddOpen}
          returnFocusTo={editButton}
        />
      )}
      {assigning && (
        <AssignRefereeModal
          tournamentId={tournamentId}
          refereeId={assigning.referee.user_id}
          refereeName={`${assigning.referee.first_name} ${assigning.referee.last_name}`}
          events={events}
          initial={assigning.initial}
          previous={assigning.referee.assignment && heldTarget(assigning.referee.assignment)}
          open={assignOpen}
          onOpenChange={setAssignOpen}
          returnFocusTo={editButton}
        />
      )}
      <ConfirmDeleteModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirming ? confirmTitle(confirming.referee, confirming.action) : ""}
        pending={pending}
        onConfirm={handleConfirm}
        // The changed card may be gone by the time this closes, so focus goes back to Edit Mode.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editButton.current?.focus();
        }}
      />
    </div>
  );
}

export { RefereeRoster };
