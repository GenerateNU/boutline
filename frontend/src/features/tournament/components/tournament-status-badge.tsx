import { StatusBadge } from "@/components/primitives/status-badge";
import type { TournamentStatus } from "@/features/tournament/types/tournament";
import { STATUS_LABELS, BADGE_STATUS, ADMIN_STATUS_LABELS, ADMIN_BADGE_STATUS } from "@/features/tournament/constants";

interface TournamentStatusBadgeProps extends React.ComponentProps<"div"> {
  status: TournamentStatus;
  admin?: boolean;
}

function TournamentStatusBadge({ status, admin, ...props }: TournamentStatusBadgeProps) {
  const badgeStatus = admin ? ADMIN_BADGE_STATUS : BADGE_STATUS;
  return <StatusBadge status={badgeStatus[status]} {...props} />;
}

export {
  TournamentStatusBadge,
  STATUS_LABELS as statusLabels,
  ADMIN_STATUS_LABELS as adminStatusLabels,
};
