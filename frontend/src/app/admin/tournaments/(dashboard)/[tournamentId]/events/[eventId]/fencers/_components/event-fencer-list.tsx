"use client";

import EditOutlined from "@mui/icons-material/EditOutlined";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { useToast } from "@/components/primitives/toast";
import { FencerCard } from "@/features/competitor/components/fencer-card";
import { deleteCompetitor } from "@/features/competitor/services/delete-competitor";
import { listCompetitors, type CompetitorQuery } from "@/features/competitor/services/list-competitors";
import { useInfiniteList } from "@/hooks/use-infinite-list";
import type { Competitor } from "@/features/competitor/types/competitor";
import { errorMessage } from "@/lib/error-message";

import { DeleteIconButton } from "@/components/primitives/delete-icon-button";
import { EditFencerDialog } from "./edit-fencer-dialog";

interface EventFencerListProps {
  competitors: Competitor[];
  total: number;
  pageSize: number;
  query: CompetitorQuery;
  editing: boolean;
}

function EventFencerList({ competitors, total, pageSize, query, editing }: EventFencerListProps) {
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

  return (
    <>
      <ul className="@container flex flex-col gap-3">
        {items.map((competitor) => (
          <li key={competitor.id}>
            <FencerCard
              competitor={competitor}
              staff
              onSelect={editing ? () => setEditingFencer(competitor) : undefined}
              selectIcon={editing ? <EditOutlined aria-hidden /> : undefined}
              actions={
                editing && (
                  <DeleteIconButton
                    label={`Delete ${competitor.firstName} ${competitor.lastName}`}
                    onClick={() => setFencerToDelete(competitor)}
                    className="[&_svg]:size-5"
                  />
                )
              }
            />
          </li>
        ))}
      </ul>
      <InfiniteListEnd {...end} endLabel={`All ${items.length} fencers shown`} />
      <EditFencerDialog
        competitor={editingFencer}
        onOpenChange={(open) => {
          if (!open) {
            setEditingFencer(null);
          }
        }}
      />
      <ConfirmDeleteModal
        open={fencerToDelete !== null}
        onOpenChange={(open) => !open && setFencerToDelete(null)}
        title="Delete Fencer?"
        pending={pending}
        onConfirm={confirmDelete}
      />
    </>
  );
}

export { EventFencerList };
