"use client";

import DeleteIcon from "@mui/icons-material/Delete";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Modal, ModalFooter } from "@/components/primitives/modal";
import { Text } from "@/components/primitives/text";
import { useToast } from "@/components/primitives/toast";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";
import type { TournamentEvent } from "@/features/event/types/event";
import { formatTimeLabel } from "@/lib/event-schedule";
import { pluralize } from "@/lib/pluralize";
import { apiRequest } from "@/services/api-request";
import { errorMessage } from "@/utils/error-message";

import { DeleteEventButton } from "./delete-event-button";

interface AdminEventCardProps {
  event: TournamentEvent;
  competitorCount: number;
  // Edit mode swaps the status badge for delete and drops the view link.
  editing: boolean;
}

// An ended event links to its results; any other to its admin page.
function viewLink({ id, tournament_id, status }: TournamentEvent) {
  return status === "ended"
    ? { label: "View Results", href: `/tournaments/${tournament_id}/events/${id}/results` }
    : { label: "View Event", href: `/admin/tournaments/${tournament_id}/events/${id}` };
}

function AdminEventCard({ event, competitorCount, editing }: AdminEventCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const view = viewLink(event);

  function confirmDelete() {
    startTransition(async () => {
      try {
        await apiRequest(`/events/${encodeURIComponent(event.id)}`, { method: "DELETE" });
        router.refresh();
        toast({ description: `Deleted ${event.name}` });
      } catch (err) {
        toast({ description: errorMessage(err) });
      }
      setConfirming(false);
    });
  }

  return (
    <Card className="gap-3">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Text as="h2" variant="title" className="uppercase">
            {event.name}
          </Text>
          <Text variant="caption" className="flex items-center gap-1">
            <ScheduleOutlined aria-hidden className="size-4 shrink-0" />
            {event.start_time ? formatTimeLabel(event.start_time) : "Time TBC"}
          </Text>
          <Text variant="caption" className="flex items-center gap-1">
            <GroupsOutlined aria-hidden className="size-4 shrink-0" />
            {competitorCount} {pluralize(competitorCount, "competitor")}
          </Text>
        </div>
        {editing ? (
          <DeleteEventButton
            eventName={event.name}
            deletable={event.status === "upcoming"}
            onDelete={() => setConfirming(true)}
          />
        ) : (
          <EventStatusBadge status={event.status} />
        )}
      </div>

      {editing ? null : (
        <Button asChild variant="tonal" className="w-full">
          <Link href={view.href}>{view.label}</Link>
        </Button>
      )}

      <Modal
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete Event?"
        description="You cannot undo this change later."
        icon={
          <span className="flex size-18 items-center justify-center rounded-[20px] bg-red-light">
            <DeleteIcon aria-hidden fontSize="large" className="text-red-dark" />
          </span>
        }
      >
        <ModalFooter>
          <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={confirmDelete}>
            Confirm
          </Button>
        </ModalFooter>
      </Modal>
    </Card>
  );
}

export { AdminEventCard };
