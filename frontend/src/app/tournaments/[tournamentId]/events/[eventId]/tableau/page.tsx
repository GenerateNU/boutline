import { getTableau } from "@/features/tableau/services/get-tableau";
import { TableauView } from "@/features/tableau/components/tableau-view";

interface TableauTabProps extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/tableau"> {}

export default async function TableauTab({ params }: TableauTabProps) {
  const { tournamentId, eventId } = await params;
  const tableau = await getTableau(eventId);

  return (
    <TableauView
      tableau={tableau}
      event={{ tournamentId, eventId }}
    />
  );
}
