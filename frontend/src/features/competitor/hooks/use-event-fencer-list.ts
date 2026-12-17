import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useToast } from "@/components/primitives/toast";
import { deleteCompetitor } from "@/features/competitor/services/delete-competitor";
import { listCompetitors, type CompetitorQuery } from "@/features/competitor/services/list-competitors";
import { useInfiniteList } from "@/hooks/use-infinite-list";
import type { Competitor } from "@/features/competitor/types/competitor";
import { errorMessage } from "@/lib/error-message";

interface EventFencerListOptions {
  competitors: Competitor[];
  total: number;
  pageSize: number;
  query: CompetitorQuery;
}

export function useEventFencerList({ competitors, total, pageSize, query }: EventFencerListOptions) {
  const router = useRouter();
  const { toast } = useToast();
  const [editingFencer, setEditingFencer] = useState<Competitor | null>(null);
  const [fencerToDelete, setFencerToDelete] = useState<Competitor | null>(null);
  const [pending, startTransition] = useTransition();
  const { items, ...end } = useInfiniteList(competitors, total, async (offset) => {
    const { data } = await listCompetitors(query, pageSize, offset);
    return data;
  });

  function confirmDelete() {
    if (!fencerToDelete) {
      return;
    }
    const { id } = fencerToDelete;
    startTransition(async () => {
      try {
        await deleteCompetitor(id);
        toast({ description: "Fencer deleted" });
        router.refresh();
        setFencerToDelete(null);
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
    });
  }

  return { items, end, editingFencer, setEditingFencer, fencerToDelete, setFencerToDelete, pending, confirmDelete };
}
