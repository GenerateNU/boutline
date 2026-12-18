import { listCompetitorEvents } from "@/features/competitor/services/list-competitor-events";
import { Competitor } from "@/features/competitor/types/competitor";
import { useLiveQuery } from "@/hooks/use-live-query";

// Fetched on mount, i.e. on each opening.
export function useFencerEvents(fencer: Competitor) {
  const { value: events, error } = useLiveQuery(
    fencer.id,
    () => listCompetitorEvents(fencer.id),
    { poll: false },
  );
  return { events, error };
}
