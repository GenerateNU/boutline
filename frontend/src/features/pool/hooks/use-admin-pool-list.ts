import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import type { PoolBoard } from "@/features/pool/types/pool-board";
import { errorMessage } from "@/lib/error-message";

import { deletePool } from "@/features/pool/services/delete-pool";

export function useAdminPoolList(pools: PoolBoard[]) {
  const router = useRouter();
  const { toast } = useToast();
  const [poolToDelete, setPoolToDelete] = useState<PoolBoard | null>(null);
  const [poolToEdit, setPoolToEdit] = useState<PoolBoard | null>(null);
  const [pending, startTransition] = useTransition();
  const sorted = pools.toSorted((a, b) => a.number - b.number);

  function confirmDelete() {
    if (!poolToDelete) {
      return;
    }
    const { id } = poolToDelete;
    startTransition(async () => {
      try {
        await deletePool(id);
        toast({ description: "Pool deleted" });
        router.refresh();
        setPoolToDelete(null);
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  const otherFencerIds = pools
    .filter((pool) => pool.id !== poolToEdit?.id)
    .flatMap((pool) => pool.fencers.map((fencer) => fencer.competitor_id));

  return { poolToDelete, setPoolToDelete, poolToEdit, setPoolToEdit, pending, sorted, otherFencerIds, confirmDelete };
}
