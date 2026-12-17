"use client";

import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import type { PoolBoard } from "@/features/pool/types/pool-board";

import { useAdminPoolList } from "@/features/pool/hooks/use-admin-pool-list";
import { AdminPoolCard } from "./admin-pool-card";
import { EditPoolDialog } from "./edit-pool-dialog";

interface AdminPoolListProps {
  pools: PoolBoard[];
  editing: boolean;
  poolsPath: string;
  tournamentId: string;
  eventId: string;
  maxFencers: number;
}

function AdminPoolList({ pools, editing, poolsPath, tournamentId, eventId, maxFencers }: AdminPoolListProps) {
  const { poolToDelete, setPoolToDelete, poolToEdit, setPoolToEdit, pending, sorted, otherFencerIds, confirmDelete } =
    useAdminPoolList(pools);

  return (
    <>
      <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-3">
        {sorted.map((pool) => (
          <li key={pool.id}>
            <AdminPoolCard
              pool={pool}
              editing={editing}
              poolsPath={poolsPath}
              onEdit={setPoolToEdit}
              onDelete={setPoolToDelete}
            />
          </li>
        ))}
      </ul>
      <ConfirmDeleteModal
        open={poolToDelete !== null}
        onOpenChange={(open) => !open && setPoolToDelete(null)}
        title="Delete Pool?"
        pending={pending}
        onConfirm={confirmDelete}
      />
      {poolToEdit && (
        <EditPoolDialog
          key={poolToEdit.id}
          pool={poolToEdit}
          onOpenChange={(open) => !open && setPoolToEdit(null)}
          tournamentId={tournamentId}
          eventId={eventId}
          maxFencers={maxFencers}
          excludedIds={otherFencerIds}
        />
      )}
    </>
  );
}

export { AdminPoolList };
