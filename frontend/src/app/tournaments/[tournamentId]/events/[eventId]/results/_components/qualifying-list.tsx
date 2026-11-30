import type { EventStatus } from "@/features/event/types/event";
import type { QualifyingFencer } from "../_types/qualifying-results";
import { QualifyingFencerCard } from "./qualifying-fencer-card";

interface QualifyingListProps {
  fencers: QualifyingFencer[];
  eventName: string;
  eventStatus: EventStatus;
}

function QualifyingList({ fencers, eventName, eventStatus }: QualifyingListProps) {
  return (
    <ul className="flex flex-col gap-3">
      {fencers.map((fencer) => (
        <li key={fencer.id}>
          <QualifyingFencerCard fencer={fencer} eventName={eventName} eventStatus={eventStatus} />
        </li>
      ))}
    </ul>
  );
}

export { QualifyingList };
