import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";

import { Text } from "@/components/primitives/text";
import { EventStartedAt } from "@/features/event/components/event-started-at";
import { formatTimeLabel } from "@/lib/event-schedule";

interface EventStartTimesProps {
  startTime: string | null;
  startedAt: string | null;
}

function EventStartTimes({ startTime, startedAt }: EventStartTimesProps) {
  return (
    <>
      <Text variant="caption" className="flex items-center gap-1">
        <ScheduleOutlined aria-hidden className="size-4 shrink-0" />
        {startTime ? formatTimeLabel(startTime) : "Time TBC"}
      </Text>
      <EventStartedAt startedAt={startedAt} />
    </>
  );
}

export { EventStartTimes };
