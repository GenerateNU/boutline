import { getNextFencerBout } from "@/features/competitor/services/get-next-fencer-bout";
import { Competitor } from "@/features/competitor/types/competitor";
import { useLiveQuery } from "@/hooks/use-live-query";

// Null until loaded; a null bout means none left.
export function useNextFencerBout(fencer: Competitor) {
  const { value: bout, error, updatedAt } = useLiveQuery(
    fencer.id,
    () => getNextFencerBout(fencer.id),
    { poll: false },
  );
  const loaded = updatedAt !== null || error !== null;
  return loaded ? { bout, error } : null;
}
