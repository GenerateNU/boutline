import type { EventStatus } from "@/features/event/types/event";
import type { QualifyingFencer } from "../_types/qualifying-results";
import { QualifyingHeading } from "./qualifying-heading";
import { QualifyingList } from "./qualifying-list";

interface QualifyingSectionProps {
  title: string;
  fencers: QualifyingFencer[];
  eventName: string;
  eventStatus: EventStatus;
}

function QualifyingSection({ title, ...list }: QualifyingSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <QualifyingHeading>{title}</QualifyingHeading>
      <QualifyingList {...list} />
    </section>
  );
}

export { QualifyingSection };
