import { useSyncExternalStore } from "react";

// Whether a CSS media query matches, kept current as the window resizes. The server
// can't know, so it renders as if the query doesn't match.
function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export { useMediaQuery };
