"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { SearchBar } from "@/components/primitives/search-bar";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { poolBoutDetail } from "@/features/pool/lib/pool-bout-detail";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { useSyncUrlParams } from "@/features/tournament/hooks/use-sync-url-params";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";
import { toQuery } from "@/lib/search-params";
import { errorMessage } from "@/utils/error-message";

import { boutDraftKeys } from "../bout-draft-helpers";
import { useInitialBoutFilters } from "../_hooks/use-initial-bout-filters";
import { boutFiltersToUrlParams } from "../_services/bout-filters-params";
import { deleteBout } from "../_services/delete-bout";
import { filterBouts } from "../_services/filter-bouts";

import { AdminBoutCard } from "./admin-bout-card";
import { EditModeLink } from "../../../../../_components/edit-mode-link";
import { BoutAuditLogDialog } from "./bout-audit-log-dialog";
import { BoutStatusFilterSheet } from "./bout-status-filter-sheet";
import { EditBoutDialog } from "./edit-bout-dialog";

const SEARCH_DEBOUNCE_MS = 300;

interface PoolBoutBoardProps {
  pool: PoolBoard;
  editing: boolean;
  canManage: boolean;
  poolPath: string;
  refereeBasePath: string;
}

export function PoolBoutBoard({ pool, editing, canManage, poolPath, refereeBasePath }: PoolBoutBoardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const keys = boutDraftKeys(pool.id);
  const initialFilters = useInitialBoutFilters();
  const [search, setSearch] = useState(() => loadingDraft(keys.search, initialFilters.search));
  const [statuses, setStatuses] = useState(() => loadingDraft(keys.statuses, initialFilters.statuses));
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const settledSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const debouncedSearch = search.trim() === "" ? "" : settledSearch;

  useSyncUrlParams(boutFiltersToUrlParams(debouncedSearch, statuses));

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
        <EditModeLink editing={editing} path={poolPath} searchParams={toQuery(searchParams)} className="self-start" />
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
