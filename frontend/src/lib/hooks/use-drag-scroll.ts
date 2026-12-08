"use client";

import { useRef, useState } from "react";

// Movement under this many pixels is a click on a button, not a drag.
const DRAG_THRESHOLD = 5;

interface Drag {
  pointerId: number;
  startX: number;
  startScrollLeft: number;
  dragging: boolean;
}

// Lets a mouse drag a horizontal scroller sideways, as touch already can. The
// handlers go on the scroller itself.
function useDragScroll() {
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [dragging, setDragging] = useState(false);

  function onPointerDown(event: React.PointerEvent<HTMLElement>) {
    // Touch and pen scroll natively; handling them here would fight that.
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }
    // A drag that ended outside the scroller never produced a click to swallow.
    suppressClick.current = false;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      dragging: false,
    };
  }

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) {
      return;
    }
    const dx = event.clientX - current.startX;
    if (!current.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) {
        return;
      }
      // Captured only once it's a drag, so a click still lands on the button under it.
      current.dragging = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    event.currentTarget.scrollLeft = current.startScrollLeft - dx;
  }

  function onPointerEnd(event: React.PointerEvent<HTMLElement>) {
    if (drag.current?.pointerId !== event.pointerId) {
      return;
    }
    suppressClick.current = drag.current.dragging;
    drag.current = null;
    setDragging(false);
  }

  // Releasing a drag over a button would otherwise click it.
  function onClickCapture(event: React.MouseEvent<HTMLElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  return {
    dragging,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClickCapture,
    },
  };
}

export { useDragScroll };
