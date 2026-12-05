import PlayCircleOutlined from "@mui/icons-material/PlayCircleOutlined";

import { Text } from "@/components/primitives/text";
import { formatTimeLabel } from "@/lib/event-schedule";

interface EventStartedAtProps {
  startedAt: string | null;
}

function EventStartedAt({ startedAt }: EventStartedAtProps) {
  if (!startedAt) {
    return null;
  }

  return (
    <Text variant="caption" className="flex items-center gap-1">
      <PlayCircleOutlined aria-hidden className="size-4 shrink-0" />
      {`Started at ${formatTimeLabel(startedAt)}`}
    </Text>
  );
}

export { EventStartedAt };
