import { RefObject, useEffect } from "react";

// Centres the child matching `selector` in a sideways scroller whenever
// `selectedKey` changes, so a selection set from outside never sits hidden off
// an edge. scroll-smooth on the scroller animates it.
function useCenterSelected(
  scrollerRef: RefObject<HTMLElement | null>,
  selector: string,
  selectedKey: unknown,
  enabled = true,
) {
  useEffect(() => {
    const scroller = scrollerRef.current;
    const selected = scroller?.querySelector<HTMLElement>(selector);
    if (!enabled || !scroller || !selected) {
      return;
    }
    scroller.scrollLeft =
      selected.offsetLeft - (scroller.clientWidth - selected.offsetWidth) / 2;
  }, [scrollerRef, selector, selectedKey, enabled]);
}

export { useCenterSelected };
