import { CircularProgress } from "@/components/primitives/circular-progress";
import { ErrorState } from "@/components/primitives/error-state";
import { Text } from "@/components/primitives/text";

interface InfiniteListEndProps {
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  endRef: (node: Element | null) => void;
  retry: () => void;
  loadedMore: boolean;
  // Closes a list that scrolled past its first page, e.g. "All 60 fencers shown".
  endLabel: string;
}

// What follows a list fed by useInfiniteList: a spinner while more are left, why
// loading stopped with a retry, or once a list has paged, the line saying it's all
// there. The spinner is also the marker that loads the next page as it scrolls into
// view, so the server renders it and it spins before the page hydrates and can load
// anything; it stays the same element through each load.
function InfiniteListEnd({ loading, hasMore, error, endRef, retry, loadedMore, endLabel }: InfiniteListEndProps) {
  if (error) {
    return <ErrorState message={error} retry={retry} />;
  }
  if (!loading && !hasMore) {
    return loadedMore ? (
      <Text variant="caption" className="py-3 text-center">
        {endLabel}
      </Text>
    ) : null;
  }
  return (
    <div
      ref={endRef}
      role="status"
      className="flex justify-center py-3 transition-opacity duration-150 ease-in-out starting:opacity-0"
    >
      <CircularProgress value={25} aria-hidden className="size-6 motion-safe:animate-spin-ease" />
      <span className="sr-only">Loading more</span>
    </div>
  );
}

export { InfiniteListEnd };
