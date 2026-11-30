"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { SearchBar } from "@/components/primitives/search-bar";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";
import type { PoolBoard, PoolStatus } from "@/features/pool/types/pool-board";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";
import { errorMessage } from "@/utils/error-message";

import { deleteBout } from "../_services/delete-bout";
import { filterBouts } from "../_services/filter-bouts";

import { AdminBoutCard } from "./admin-bout-card";
import { EditModeLink } from "../../../_components/edit-mode-link";
import { BoutAuditLogDialog } from "./bout-audit-log-dialog";
import { BoutStatusFilterSheet } from "./bout-status-filter-sheet";
import { EditBoutDialog } from "./edit-bout-dialog";

const NO_STATUSES: PoolStatus[] = [];

// The pool's loading screen parks its search and status filter under these, so they carry over.
export function boutDraftKeys(poolId: string) {
  return { search: `bout-search:${poolId}`, statuses: `bout-statuses:${poolId}` };
}

interface PoolBoutBoardProps {
  pool: PoolBoard;
  editing: boolean;
  canManage: boolean;
  poolPath: string;
  refereeBasePath: string;
}

export function PoolBoutBoard({ pool, editing, canManage, poolPath, refereeBasePath }: PoolBoutBoardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const keys = boutDraftKeys(pool.id);
  const [search, setSearch] = useState(() => loadingDraft(keys.search, ""));
  const [statuses, setStatuses] = useState(() => loadingDraft(keys.statuses, NO_STATUSES));
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const details = filterBouts(pool, search, statuses)
    .map((bout) => poolBoutDetail(pool, bout.id))
    .filter((detail) => detail !== null);
  const editBout = pool.bouts.find((bout) => bout.id === editId) ?? null;
  const auditBout = pool.bouts.find((bout) => bout.id === auditId) ?? null;

  function confirmDelete() {
    if (!deleteId) {
      return;
    }
    startTransition(async () => {
      try {
        await deleteBout(deleteId);
        toast({ description: "Bout deleted" });
        setDeleteId(null);
        router.refresh();
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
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
        details.map((detail) => (
          <AdminBoutCard
            key={detail.id}
            detail={detail}
            editing={editing}
            refereeBasePath={refereeBasePath}
            onEdit={() => setEditId(detail.id)}
            onDelete={() => setDeleteId(detail.id)}
            onAuditLog={() => setAuditId(detail.id)}
          />
        ))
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
