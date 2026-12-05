import { Text } from "@/components/primitives/text";
import { EventStartTimes } from "@/features/event/components/event-start-times";
import type { TournamentEvent } from "@/features/event/types/event";

interface EventTitleProps {
  name: string;
  // The loading screen omits this because it doesn't know the times yet.
  schedule?: Pick<TournamentEvent, "start_time" | "started_at">;
}

function EventTitle({ name, schedule }: EventTitleProps) {
  return (
    <>
      <Text as="h1" variant="heading" className="truncate font-manrope">
        {name}
      </Text>
      {schedule ? <EventStartTimes startTime={schedule.start_time} startedAt={schedule.started_at} /> : null}
    </>
  );
}

export { EventTitle };
