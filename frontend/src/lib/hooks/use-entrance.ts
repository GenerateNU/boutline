"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// Keys with an instance on screen. A loading screen and the page replacing it each draw
// their own copy, and the page's copy renders while the loading screen's is still mounted.
const mounted = new Set<string>();

const subscribe = () => () => {};

// Whether this mount plays its entrance. Decided once: a copy replacing one already on
// screen skips it, and so does hydration, since the server markup can't know whether its
// loading screen was streamed first.
function useEntrance(key: string): boolean {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [entrance] = useState(() => hydrated && !mounted.has(key));

  useEffect(() => {
    mounted.add(key);
    return () => {
      mounted.delete(key);
    };
  }, [key]);

  return entrance;
}

export { useEntrance };
