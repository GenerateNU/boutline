"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { RefereeCard, type Referee } from "@/features/referee/components/referee-card";
import { listReferees } from "@/features/referee/services/listReferees";
import type { RefereeFilters, RefereeResponse } from "@/features/referee/types/referee";
import { useInfiniteList } from "@/lib/hooks/use-infinite-list";
import { apiRequest } from "@/services/api-request";
import { errorMessage } from "@/utils/error-message";

import type { PoolOption } from "../_services/get-tournament-pools";
import { AddRefereeDialog } from "./add-referee-dialog";

// The API row, shaped for RefereeCard.
function toReferee({ user_id, first_name, last_name, occupied, pool_number }: RefereeResponse): Referee {
  return {
    id: user_id,
    name: `${first_name} ${last_name}`,
    occupied,
    pool: pool_number === null ? undefined : `Pool ${pool_number}`,
  };
}

interface RefereeRosterProps {
  tournamentId: string;
  referees: RefereeResponse[];
  total: number;
  pageSize: number;
  // The first page's filters, which every later page keeps.
  filters: RefereeFilters;
  pools: PoolOption[];
  // Admins add and remove; referees see the same roster read-only.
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
  pools,
  canManage,
  emptyMessage,
}: RefereeRosterProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [refereeToRemove, setRefereeToRemove] = useState<Referee | null>(null);
  const [pending, startTransition] = useTransition();
  const addButton = useRef<HTMLButtonElement>(null);
  const { items, ...end } = useInfiniteList(referees, total, async (offset) => {
    const { data } = await listReferees(tournamentId, pageSize, offset, filters);
    return data;
  });
  const rows = items.map(toReferee);

  // Runs from the "Remove referee?" confirmation, then refreshes the roster.
  function confirmRemove() {
    if (!refereeToRemove) {
      return;
    }
    const { id, name } = refereeToRemove;
    startTransition(async () => {
      try {
        await apiRequest(
          `/tournaments/${encodeURIComponent(tournamentId)}/users/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        router.refresh();
        toast({ description: `Removed ${name}` });
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
      setRefereeToRemove(null);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {canManage && (
        <Button ref={addButton} className="self-start" onClick={() => setAddOpen(true)}>
          Add Referees
        </Button>
      )}
      {rows.length === 0 ? (
        <Text variant="muted">{emptyMessage}</Text>
      ) : (
        <RefereeCard
          referees={rows}
          // Remove only asks first; confirmRemove does the delete.
          onRemove={
            canManage
              ? (id) => setRefereeToRemove(rows.find((row) => row.id === id) ?? null)
              : undefined
          }
        />
      )}
      <InfiniteListEnd {...end} endLabel={`All ${rows.length} referees shown`} />
      {canManage && (
        <AddRefereeDialog
          tournamentId={tournamentId}
          pools={pools}
          open={addOpen}
          onOpenChange={setAddOpen}
          returnFocusTo={addButton}
        />
      )}
      <Modal
        open={refereeToRemove !== null}
        onOpenChange={(open) => !open && setRefereeToRemove(null)}
        title="Remove referee?"
        description={`${refereeToRemove?.name ?? ""} will no longer be a referee for this tournament.`}
        // The removed row is gone by the time this closes, so focus goes back to Add Referees.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          addButton.current?.focus();
        }}
      >
        <ModalFooter>
          <Button type="button" variant="outline" onClick={() => setRefereeToRemove(null)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={confirmRemove}>
            Remove
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

export { RefereeRoster };
