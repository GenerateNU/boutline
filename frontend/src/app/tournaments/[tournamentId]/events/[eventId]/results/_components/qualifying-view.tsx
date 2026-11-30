import { Text } from "@/components/primitives/text";
import type { EventStatus } from "@/features/event/types/event";
import { splitQualifying } from "../_services/split-qualifying";
import type { QualifyingFencer } from "../_types/qualifying-results";
import { FadingScrollArea } from "./fading-scroll-area";
import { QualifyingHeading } from "./qualifying-heading";
import { QualifyingList } from "./qualifying-list";
import { QualifyingSection } from "./qualifying-section";
import { QualifyingSummary } from "./qualifying-summary";

interface QualifyingViewProps {
  fencers: QualifyingFencer[];
  eventName: string;
  eventStatus: EventStatus;
}

function QualifyingView({ fencers, eventName, eventStatus }: QualifyingViewProps) {
  const { drawn, qualifiers, disqualifiers, qualifiedPercent } = splitQualifying(fencers);
  const section = { eventName, eventStatus };

  if (!drawn) {
    return (
      <QualifyingLayout
        header={
          <>
            <Text variant="muted">Qualifiers are set once the tableau is drawn.</Text>
            <QualifyingHeading>Standings</QualifyingHeading>
          </>
        }
      >
        <QualifyingList fencers={fencers} {...section} />
      </QualifyingLayout>
    );
  }

  return (
    <QualifyingLayout
      header={
        <QualifyingSummary
          qualifiers={qualifiers.length}
          disqualifiers={disqualifiers.length}
          qualifiedPercent={qualifiedPercent}
        />
      }
    >
      {qualifiers.length > 0 && <QualifyingSection title="Qualifiers" fencers={qualifiers} {...section} />}
      {disqualifiers.length > 0 && (
        <QualifyingSection title="Disqualifiers" fencers={disqualifiers} {...section} />
      )}
    </QualifyingLayout>
  );
}

interface QualifyingLayoutProps {
  header: React.ReactNode;
  children: React.ReactNode;
}

// The tab has a fixed height like the tableau, so the summary stays put and only
// the fencer lists scroll.
function QualifyingLayout({ header, children }: QualifyingLayoutProps) {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex shrink-0 flex-col gap-3">{header}</div>
      <FadingScrollArea>{children}</FadingScrollArea>
    </div>
  );
}

export { QualifyingView };
