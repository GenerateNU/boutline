import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { loadingDraft } from "@/hooks/use-loading-draft";
import { errorMessage } from "@/lib/error-message";

import { boutDraftKeys, NO_STATUSES } from "@/features/bout/lib/bout-draft-helpers";
import { deleteBout } from "@/features/bout/services/delete-bout";
import { filterBouts } from "@/features/bout/lib/filter-bouts";

export function usePoolBoutBoard(pool: PoolBoard) {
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

  return {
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
  };
}
