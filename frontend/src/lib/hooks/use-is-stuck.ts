import { useEffect, useRef, useState } from "react";

// Whether a `sticky` element has stuck, watched through a zero-height sentinel placed
// just before it in the flow: once the sentinel scrolls above the line the element
// sticks at (`top` px below the viewport's top), the element is pinned there.
export function useIsStuck(top: number) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Out of view below the fold isn't stuck, only out of view above the line.
        const aboveLine = entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0);
        setStuck(!entry.isIntersecting && aboveLine);
      },
      { rootMargin: `-${top}px 0px 0px 0px` },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [top]);

  return { sentinelRef, stuck };
}
