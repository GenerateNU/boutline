"use client";

import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import Link from "next/link";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { ConfirmDeleteModal } from "@/components/primitives/confirm-delete-modal";
import { Text } from "@/components/primitives/text";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";
import type { TournamentEvent } from "@/features/event/types/event";
import { formatTimeLabel } from "@/features/event/lib/event-schedule";
import { pluralize } from "@/lib/pluralize";

import { useAdminEventCard } from "@/features/event/hooks/use-admin-event-card";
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
  const { confirming, setConfirming, pending, confirmDelete } = useAdminEventCard(event);
  const view = viewLink(event);

  return (
    <Card className="h-full gap-3">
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
        <Button asChild variant="tonal" className="mt-auto w-full">
          <Link href={view.href}>{view.label}</Link>
        </Button>
      )}

      <ConfirmDeleteModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete Event?"
        pending={pending}
        onConfirm={confirmDelete}
      />
    </Card>
  );
}

export { AdminEventCard };
