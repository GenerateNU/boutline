import { useEffect, useRef, useState } from "react";

// Appends pages after `initial` as the element given `endRef` scrolls within 200px
// of the viewport. `endRef` takes any element, so the end can be marked inside a
// list or after it. A new `initial` array (a search, a refresh) drops loaded pages.
function useInfiniteList<T>(
  initial: T[],
  total: number,
  loadPage: (offset: number) => Promise<T[]>,
) {
  const [more, setMore] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shownInitial, setShownInitial] = useState(initial);
  const [end, endRef] = useState<Element | null>(null);
  const loadPageRef = useRef(loadPage);
  const initialRef = useRef(initial);
  useEffect(() => {
    loadPageRef.current = loadPage;
    initialRef.current = initial;
  });

  if (shownInitial !== initial) {
    setShownInitial(initial);
    setMore([]);
    setError(null);
  }

  const items = [...initial, ...more];
  const hasMore = items.length < total && !error;

  // Re-observing after each page fires again while the end is still on screen, so a
  // tall screen keeps loading until the list reaches past it.
  useEffect(() => {
    if (!end || loading || !hasMore) {
      return;
    }
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }
        observer.disconnect();
        setLoading(true);
        try {
          const page = await loadPageRef.current(items.length);
          // A search that landed mid-load replaced the list this page continued.
          if (initialRef.current === initial) {
            setMore((m) => [...m, ...page]);
          }
        } catch (err) {
          if (initialRef.current === initial) {
            setError(err instanceof Error ? err.message : "Couldn't load more");
          }
        } finally {
          setLoading(false);
        }
      },
      { rootMargin: "0px 0px 200px 0px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [end, initial, loading, hasMore, items.length]);

  return { items, loading, hasMore, error, endRef };
}

export { useInfiniteList };
