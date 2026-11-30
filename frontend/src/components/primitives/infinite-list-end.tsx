import { CircularProgress } from "@/components/primitives/circular-progress";

interface InfiniteListEndProps {
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  endRef: (node: Element | null) => void;
}

// What follows a list fed by useInfiniteList: a spinner while a page loads, the
// marker that loads the next one as it scrolls into view, or why loading stopped.
// The spinner fades in on mount so a quick page doesn't flash it.
function InfiniteListEnd({ loading, hasMore, error, endRef }: InfiniteListEndProps) {
  if (loading) {
    return (
      <div
        role="status"
        className="flex justify-center py-3 transition-opacity duration-150 ease-in-out starting:opacity-0"
      >
        <CircularProgress value={25} aria-hidden className="size-6 motion-safe:animate-spin-ease" />
        <span className="sr-only">Loading more</span>
      </div>
    );
  }
  if (error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    );
  }
  return hasMore ? <div ref={endRef} aria-hidden /> : null;
}

export { InfiniteListEnd };
