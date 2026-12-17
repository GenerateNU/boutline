import ChevronRightOutlined from "@mui/icons-material/ChevronRightOutlined";

import { Text } from "@/components/primitives/text";
import { EventLink } from "@/features/event/components/event-link";
import { EventStatusBadge } from "@/features/event/components/event-status-badge";
import type { TournamentEvent } from "@/features/event/types/event";
import { formatDayTimeLabel, formatTimeLabel } from "@/features/event/lib/event-schedule";

interface EventRowProps {
  event: TournamentEvent;
  // Adds the day to the start time, for lists spanning the tournament's days.
  withDate?: boolean;
  // Defaults to the event's Pools tab.
  href?: string;
}

function EventRow({ event, withDate = false, href }: EventRowProps) {
  const formatStart = withDate ? formatDayTimeLabel : formatTimeLabel;
  return (
    <EventLink
      event={event}
      href={href}
      className="flex items-center gap-3 py-3 pr-2 pl-4 transition-colors hover:bg-blue-lightest"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Text variant="caption">
          {event.start_time ? formatStart(event.start_time) : "TBC"}
        </Text>
        <Text variant="subtitle" className="truncate uppercase">
          {event.name}
        </Text>
      </div>
      <EventStatusBadge status={event.status} />
      <ChevronRightOutlined aria-hidden className="size-6 shrink-0 text-neutral-muted" />
    </EventLink>
  );
}

export { EventRow };
