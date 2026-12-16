import { cn } from "cn";

import { Text } from "@/components/primitives/text";
import { CalendarButton } from "@/features/tournament/components/calendar-button";
import { formatDateLabel } from "@/features/tournament/lib/date-param";

interface TournamentListHeadingProps {
  date?: string;
  className?: string;
}

// The caption says which dates the list covers, and doubles as the hint that a day
// can be picked while none is. From lg the calendar moves up beside the filter button.
function TournamentListHeading({ date, className }: TournamentListHeadingProps) {
  return (
    <div className={cn("flex items-center justify-between px-6 py-1.25", className)}>
      <div className="flex flex-col gap-0.5">
        <Text as="h1" variant="title">
          Tournaments
        </Text>
        <Text variant="caption">
          {date ? (
            formatDateLabel(date, "EEEE, MMMM d")
          ) : (
            <>All dates &middot; Pick a day to see its schedule</>
          )}
        </Text>
      </div>
      <CalendarButton submitLabel="Show Tournaments" className="lg:hidden" />
    </div>
  );
}

export { TournamentListHeading };
