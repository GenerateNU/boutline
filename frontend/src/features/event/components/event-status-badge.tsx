import { StatusBadge } from "@/components/primitives/status-badge";
import type { EventStatus } from "@/features/event/types/event";
import { BADGE_STATUS } from "@/features/event/constants";

interface EventStatusBadgeProps extends React.ComponentProps<"div"> {
  status: EventStatus;
}

function EventStatusBadge({ status, ...props }: EventStatusBadgeProps) {
  return <StatusBadge status={BADGE_STATUS[status]} {...props} />;
}

export { EventStatusBadge };
