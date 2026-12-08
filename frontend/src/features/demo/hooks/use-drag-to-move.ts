"use client";

import { PointerEvent, useRef, useState } from "react";

export const DRAG_THRESHOLD_PX = 6;

export interface Point {
  x: number;
  y: number;
}

interface DragOptions {
  // Button's current top-left, so grabbing doesn't make it jump.
  getOrigin: () => Point;
  clamp: (point: Point) => Point;
  onTap: () => void;
  onDrop: (point: Point) => void;
}

interface Gesture {
  start: Point;
  origin: Point;
  moved: boolean;
}

export function useDragToMove({ getOrigin, clamp, onTap, onDrop }: DragOptions) {
  const gesture = useRef<Gesture | null>(null);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);

  function pointFor(event: PointerEvent, current: Gesture): Point {
    return clamp({
      x: current.origin.x + event.clientX - current.start.x,
      y: current.origin.y + event.clientY - current.start.y,
    });
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // Right and middle clicks neither drag nor open.
    if (event.button !== 0) {
      return;
    }
    gesture.current = {
      start: { x: event.clientX, y: event.clientY },
      origin: getOrigin(),
      moved: false,
    };
    // jsdom lacks pointer capture.
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (!current) {
      return;
    }
    const distance = Math.hypot(event.clientX - current.start.x, event.clientY - current.start.y);
    if (!current.moved && distance <= DRAG_THRESHOLD_PX) {
      return;
    }
    current.moved = true;
    setDragPoint(pointFor(event, current));
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    gesture.current = null;
    if (!current) {
      return;
    }
    if (current.moved) {
      setDragPoint(null);
      onDrop(pointFor(event, current));
    } else {
      onTap();
    }
  }

  function onPointerCancel() {
    gesture.current = null;
    setDragPoint(null);
  }

  return {
    dragPoint,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  };
}
