"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

interface Offset {
  x: number;
  y: number;
}

const SLIDE: KeyframeAnimationOptions = { duration: 250, easing: "ease-in-out" };

// Offsets ignore scrolling and running slides, so they compare across renders; the list must be its items' offsetParent.
function measure(list: HTMLElement, keys: string[]): Map<string, Offset> {
  return new Map(
    keys.map((key, index) => {
      const item = list.children[index] as HTMLElement;
      return [key, { x: item.offsetLeft, y: item.offsetTop }];
    }),
  );
}

function isReordered(previous: string[], keys: string[]): boolean {
  const sameItems = previous.length === keys.length && keys.every((key) => previous.includes(key));
  return sameItems && keys.some((key, index) => key !== previous[index]);
}

// When the same items come back in a new order, slides each moved item from its old spot to its
// new one (FLIP) instead of letting it jump. Filtering, paging and resizing don't animate.
function useReorderAnimation<T extends HTMLElement>(keys: string[]) {
  const listRef = useRef<T>(null);
  const offsets = useRef(new Map<string, Offset>());
  const previousKeys = useRef<string[]>([]);

  useLayoutEffect(() => {
    const list = listRef.current!;
    const next = measure(list, keys);
    const moves = isReordered(previousKeys.current, keys)
      ? keys.flatMap((key, index) => {
          const from = offsets.current.get(key)!;
          const to = next.get(key)!;
          const dx = from.x - to.x;
          const dy = from.y - to.y;
          return dx || dy ? [{ item: list.children[index], dx, dy }] : [];
        })
      : [];

    if (moves.length > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const { item, dx, dy } of moves) {
        item.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], SLIDE);
      }
    }

    offsets.current = next;
    previousKeys.current = keys;
  });

  // A card above can grow or the window resize without the list re-rendering; both resize the
  // list, so re-measure then or the next slide would start from a stale spot.
  useEffect(() => {
    const list = listRef.current!;
    const observer = new ResizeObserver(() => {
      offsets.current = measure(list, previousKeys.current);
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return listRef;
}

export { useReorderAnimation };
