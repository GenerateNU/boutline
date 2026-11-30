"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

interface Offset {
  x: number;
  y: number;
}

const SLIDE_MS = 400;
const FADE_MS = 250;
const EASING = "ease-in-out";

// Each item's spot in the list's layout. Offsets ignore scrolling and the transform of a
// running slide, so they stay comparable between renders; the list must be its items' offsetParent.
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

// When the same items come back in a new order, slides each one from where it was drawn to its
// new spot (FLIP), so a moved item can be followed instead of jumping. Filtering, paging or
// resizing don't animate. Under reduced motion the moved items fade in where they land instead.
function useReorderAnimation<T extends HTMLElement>(keys: string[]) {
  const listRef = useRef<T>(null);
  const offsets = useRef(new Map<string, Offset>());
  const previousKeys = useRef<string[]>([]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const next = measure(list, keys);

    // Only items whose spot changed get a new slide; one still sliding to an unchanged spot finishes as it was.
    const moved = isReordered(previousKeys.current, keys)
      ? keys.flatMap((key, index) => {
          const from = offsets.current.get(key)!;
          const to = next.get(key)!;
          return from.x !== to.x || from.y !== to.y ? [{ item: list.children[index] as HTMLElement, from, to }] : [];
        })
      : [];

    if (moved.length > 0) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const moves = moved.map(({ item, from, to }) => {
        // A slide cut short by another reorder carries on from where it is drawn right now.
        const drawn = new DOMMatrix(getComputedStyle(item).transform);
        return { item, dx: from.x + drawn.m41 - to.x, dy: from.y + drawn.m42 - to.y };
      });
      // The item travelling farthest is the one that was toggled; it passes over its neighbours.
      const farthest = Math.max(...moves.map(({ dx, dy }) => Math.hypot(dx, dy)));

      for (const { item, dx, dy } of moves) {
        item.getAnimations().forEach((animation) => animation.cancel());
        if (reduceMotion) {
          item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: EASING });
        } else {
          const zIndex = Math.hypot(dx, dy) === farthest ? 1 : 0;
          item.animate(
            [
              { transform: `translate(${dx}px, ${dy}px)`, zIndex },
              { transform: "none", zIndex },
            ],
            { duration: SLIDE_MS, easing: EASING },
          );
        }
      }
    }

    offsets.current = next;
    previousKeys.current = keys;
  });

  // Items can move without the list re-rendering, e.g. a card above them grows or the window
  // resizes; either changes the list's size, so re-measure then to keep the next slide's start right.
  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const observer = new ResizeObserver(() => {
      offsets.current = measure(list, previousKeys.current);
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return listRef;
}

export { useReorderAnimation };
