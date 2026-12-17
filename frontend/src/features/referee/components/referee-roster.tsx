"use client";

import { Button } from "@/components/primitives/button";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { Text } from "@/components/primitives/text";
import { RefereeCard } from "@/features/referee/components/referee-card";
import type { RefereeFilters, RefereeResponse } from "@/features/referee/types/referee";

import { useRefereeRoster } from "@/features/referee/hooks/use-referee-roster";
import type { EventPools } from "@/features/pool/services/get-tournament-pools";
import { AddRefereeDialog } from "./add-referee-dialog";
import { AssignRefereeModal } from "./assign-referee-modal";
import { ConfirmAction } from "@/features/referee/types/confirm-action";

function confirmTitle({ first_name, last_name, assignment }: RefereeResponse, action: ConfirmAction) {
  const name = `${first_name} ${last_name}`;
  if (action === "remove") {
    return `Remove ${name}?`;
  }
  return `Unassign ${name} from ${assignment?.event_name ?? "their bout"}?`;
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
  const {
    editing,
    toggleEditing,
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
  } = useRefereeRoster({ tournamentId, referees, total, pageSize, filters, events });

  return (
    <div className="flex flex-col gap-4">
      {canManage && (
        <div className="flex items-center gap-2">
          <Button size="sm" fromDisabled onClick={() => setAddOpen(true)}>
            Add Referees
          </Button>
          <Button ref={editButton} size="sm" variant="outline" fromDisabled onClick={toggleEditing}>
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
          previous={assigning.previous}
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
