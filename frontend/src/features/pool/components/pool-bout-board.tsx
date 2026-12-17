"use client";

import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { SearchBar } from "@/components/primitives/search-bar";
import { Text } from "@/components/primitives/text";
import type { PoolBoard } from "@/features/pool/types/pool-board";

import { usePoolBoutBoard } from "@/features/pool/hooks/use-pool-bout-board";
import { AdminBoutCard } from "@/features/bout/components/admin-bout-card";
import { EditModeLink } from "@/features/tournament/components/edit-mode-link";
import { BoutAuditLogDialog } from "@/features/bout/components/bout-audit-log-dialog";
import { BoutStatusFilterSheet } from "@/features/bout/components/bout-status-filter-sheet";
import { EditBoutDialog } from "@/features/bout/components/edit-bout-dialog";

interface PoolBoutBoardProps {
  pool: PoolBoard;
  editing: boolean;
  canManage: boolean;
  poolPath: string;
  refereeBasePath: string;
}

export function PoolBoutBoard({ pool, editing, canManage, poolPath, refereeBasePath }: PoolBoutBoardProps) {
  const {
    search,
    setSearch,
    statuses,
    setStatuses,
    setEditId,
    deleteId,
    setDeleteId,
    setAuditId,
    pending,
    details,
    editBout,
    auditBout,
    confirmDelete,
  } = usePoolBoutBoard(pool);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-[calc(var(--container-mobile)-2rem)] gap-2">
        <SearchBar
          className="flex-1"
          placeholder="Search fencers and clubs"
          aria-label="Search fencers"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <BoutStatusFilterSheet statuses={statuses} onApply={setStatuses} />
      </div>
      {canManage && (
        <EditModeLink editing={editing} path={poolPath} className="self-start" />
      )}
      {details.length > 0 ? (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] lg:items-start">
          {details.map((detail) => (
            <AdminBoutCard
              key={detail.id}
              detail={detail}
              editing={editing}
              refereeBasePath={refereeBasePath}
              onEdit={() => setEditId(detail.id)}
              onDelete={() => setDeleteId(detail.id)}
              onAuditLog={() => setAuditId(detail.id)}
            />
          ))}
        </div>
      ) : (
        <Text variant="muted">No bouts match your search or filters.</Text>
      )}
      <ConfirmDeleteModal
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete Bout?"
        pending={pending}
        onConfirm={confirmDelete}
      />
      {editBout && <EditBoutDialog bout={editBout} pool={pool} onOpenChange={(open) => !open && setEditId(null)} />}
      {auditBout && (
        <BoutAuditLogDialog bout={auditBout} pool={pool} onOpenChange={(open) => !open && setAuditId(null)} />
      )}
    </div>
  );
}
