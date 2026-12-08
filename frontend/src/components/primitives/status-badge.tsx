import { cn } from "cn";

type Status =
  | "in-progress"
  | "upcoming"
  | "completed"
  | "not-started"
  | "live"
  | "scheduled"
  | "occupied"
  | "available"
  | "present"
  | "absent";

const STATUSES: Record<Status, { label: string; className: string }> = {
  "in-progress": {
    label: "In Progress",
    className: "bg-amber-light text-amber-dark",
  },
  upcoming: {
    label: "Upcoming",
    className: "bg-lavender-light text-lavender-dark",
  },
  completed: {
    label: "Completed",
    className: "bg-green-light text-green-dark",
  },
  "not-started": {
    label: "Not Started",
    className: "bg-surface text-neutral-secondary",
  },
  live: {
    label: "Live",
    className:
      "bg-mint-light text-mint-dark before:size-1.5 before:rounded-full before:bg-accent-green",
  },
  scheduled: { label: "Scheduled", className: "bg-blue-lightest text-blue" },
  occupied: {
    label: "Occupied",
    className: "bg-red-light text-red-dark",
  },
  available: {
    label: "Available",
    className: "bg-green-light text-green-dark",
  },
  present: { label: "Present", className: "bg-green-light text-green-dark" },
  absent: { label: "Absent", className: "bg-red-light text-red-dark" },
};

interface StatusBadgeProps extends React.ComponentProps<"div"> {
  status: Status;
}

function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  return (
    <div
      data-slot="status-badge"
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full py-0.75 pr-2.5 pl-2 text-xs font-medium whitespace-nowrap",
        STATUSES[status].className,
        className,
      )}
      {...props}
    >
      {STATUSES[status].label}
    </div>
  );
}

export { StatusBadge, type Status };
