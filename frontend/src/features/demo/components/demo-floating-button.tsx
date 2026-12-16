"use client";

import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import { KeyboardEvent, MouseEvent, useEffect, useId, useState } from "react";
import { Button } from "@/components/primitives/button";
import { useDragToMove, Point } from "../hooks/use-drag-to-move";
import {
  FloatingPosition,
  Viewport,
  clampRatio,
  leftInPx,
  snapFromPoint,
  topInPx,
} from "@/lib/demo/floating-position";

const SIZE_PX = 48;
const INSET_PX = 16;
const KEY_STEP = 0.05;

interface DemoFloatingButtonProps {
  position: FloatingPosition;
  onPositionChange: (position: FloatingPosition) => void;
  onOpen: () => void;
}

export function DemoFloatingButton({ position, onPositionChange, onOpen }: DemoFloatingButtonProps) {
  const hintId = useId();
  const [viewport, setViewport] = useState<Viewport | null>(null);

  useEffect(() => {
    function measure() {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const size = viewport ?? { width: 0, height: 0 };
  const rest: Point = {
    x: leftInPx(position.side, size.width, SIZE_PX, INSET_PX),
    y: topInPx(position, size.height, SIZE_PX, INSET_PX),
  };

  const { dragPoint, handlers } = useDragToMove({
    getOrigin: () => rest,
    clamp: (point) => ({
      x: Math.min(size.width - SIZE_PX, Math.max(0, point.x)),
      y: Math.min(size.height - SIZE_PX, Math.max(0, point.y)),
    }),
    onTap: onOpen,
    onDrop: (point) => {
      onPositionChange(
        snapFromPoint(point.x + SIZE_PX / 2, point.y + SIZE_PX / 2, size, SIZE_PX, INSET_PX),
      );
    },
  });

  // Pointer taps open on pointerup; only keyboard clicks (detail 0) open here.
  function onClick(event: MouseEvent) {
    if (event.detail === 0) {
      onOpen();
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const step = event.key === "ArrowUp" ? -KEY_STEP : KEY_STEP;
      onPositionChange({ ...position, topRatio: clampRatio(position.topRatio + step) });
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      onPositionChange({ ...position, side: event.key === "ArrowLeft" ? "left" : "right" });
    } else {
      return;
    }
    event.preventDefault();
  }

  const at = dragPoint ?? rest;

  return (
    <>
      <Button
        type="button"
        variant={null}
        size={null}
        aria-label="Demo tools"
        aria-describedby={hintId}
        data-side={position.side}
        style={{ left: at.x, top: at.y, touchAction: "none" }}
        className={`fixed z-35 size-12 cursor-grab rounded-full bg-obsidian text-white shadow-md [&_svg]:size-6 ${
          viewport ? "" : "invisible"
        } ${dragPoint ? "cursor-grabbing" : "motion-safe:transition-[left,top] motion-safe:duration-200 motion-safe:ease-in-out"}`}
        onClick={onClick}
        onKeyDown={onKeyDown}
        {...handlers}
      >
        <ScienceOutlined aria-hidden />
      </Button>
      <span id={hintId} className="sr-only">
        Press Enter to open. Arrow up and down move the button, arrow left and right switch sides.
      </span>
    </>
  );
}
