import { getTableau } from "../_services/tableau";
import { EventTabBackground } from "../_components/event-tab-background";
import { TableauView } from "./_components/tableau-view";

interface TableauTabProps extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/tableau"> {}

export default async function TableauTab({ params }: TableauTabProps) {
  const { tournamentId, eventId } = await params;
  const tableau = await getTableau(eventId);

  return (
    <div className="relative isolate -mx-4 h-[calc(100dvh-12.5rem)] overflow-clip bg-fencing-white px-4 pt-4">
      <EventTabBackground />
      <div className="h-full">
        <TableauView
          tableau={tableau}
          event={{ tournamentId, eventId }}
          boutBasePath={`/tournaments/${tournamentId}/events/${eventId}/bout`}
        />
      </div>
    </div>
  );
}
