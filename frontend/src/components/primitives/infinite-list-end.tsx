import { Loading } from "@/components/primitives/loading";

interface InfiniteListEndProps {
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  endRef: (node: Element | null) => void;
}

// What follows a list fed by useInfiniteList: a spinner while a page loads, the
// marker that loads the next one as it scrolls into view, or why loading stopped.
function InfiniteListEnd({ loading, hasMore, error, endRef }: InfiniteListEndProps) {
  if (loading) {
    return <Loading className="py-3" />;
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
