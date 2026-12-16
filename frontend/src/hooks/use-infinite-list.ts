import { useEffect, useRef, useState } from "react";

interface ListState<T> {
  // The first page these loads continue; a new one starts a new generation.
  list: T[];
  generation: number;
  more: T[];
  loading: boolean;
  error: string | null;
  // An empty page means the rows ran out before `total` said, e.g. after deletions.
  exhausted: boolean;
}

function freshState<T>(list: T[], generation: number): ListState<T> {
  return { list, generation, more: [], loading: false, error: null, exhausted: false };
}

// Appends pages after `initial` as the element given `endRef` scrolls within 200px
// of the viewport. `endRef` takes any element, so the end can be marked inside a
// list or after it. A new `initial` array (a search, a refresh) drops loaded pages.
function useInfiniteList<T>(
  initial: T[],
  total: number,
  loadPage: (offset: number) => Promise<T[]>,
) {
  const [state, setState] = useState(() => freshState(initial, 0));
  const [end, endRef] = useState<Element | null>(null);
  const loadPageRef = useRef(loadPage);
  useEffect(() => {
    loadPageRef.current = loadPage;
  });

  if (state.list !== initial) {
    setState(freshState(initial, state.generation + 1));
  }

  const { generation, more, loading, error, exhausted } = state;
  const items = [...initial, ...more];
  const hasMore = items.length < total && !error && !exhausted;

  // Re-observing after each page fires again while the end is still on screen, so a
  // tall screen keeps loading until the list reaches past it.
  useEffect(() => {
    if (!end || loading || !hasMore) {
      return;
    }
    // Every update is dropped once a newer first page has replaced this generation,
    // which the state's own queue decides, so no commit timing can let one through.
    const update = (change: (s: ListState<T>) => Partial<ListState<T>>) =>
      setState((s) => (s.generation === generation ? { ...s, ...change(s) } : s));
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }
        observer.disconnect();
        update(() => ({ loading: true }));
        try {
          const page = await loadPageRef.current(items.length);
          update((s) => ({ more: [...s.more, ...page], exhausted: page.length === 0 }));
        } catch (err) {
          update(() => ({ error: err instanceof Error ? err.message : "Couldn't load more" }));
        } finally {
          update(() => ({ loading: false }));
        }
      },
      { rootMargin: "0px 0px 200px 0px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [end, generation, loading, hasMore, items.length]);

  // Clearing the error brings the end back, which asks for the same offset again.
  function retry() {
    setState((s) => (s.generation === generation ? { ...s, error: null } : s));
  }

  return { items, loading, hasMore, error, endRef, retry, loadedMore: more.length > 0 };
}

export { useInfiniteList };
