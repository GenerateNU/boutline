"use client";

import EditOutlined from "@mui/icons-material/EditOutlined";

import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { InfiniteListEnd } from "@/components/primitives/infinite-list-end";
import { FencerCard } from "@/features/competitor/components/fencer-card";
import { type CompetitorQuery } from "@/features/competitor/services/list-competitors";
import type { Competitor } from "@/features/competitor/types/competitor";

import { DeleteIconButton } from "@/components/primitives/delete-icon-button";
import { useEventFencerList } from "@/features/competitor/hooks/use-event-fencer-list";
import { EditFencerDialog } from "./edit-fencer-dialog";

interface EventFencerListProps {
  competitors: Competitor[];
  total: number;
  pageSize: number;
  query: CompetitorQuery;
  editing: boolean;
}

function EventFencerList({ competitors, total, pageSize, query, editing }: EventFencerListProps) {
  const { items, end, editingFencer, setEditingFencer, fencerToDelete, setFencerToDelete, pending, confirmDelete } =
    useEventFencerList({ competitors, total, pageSize, query });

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
