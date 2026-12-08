export interface FloatingPosition {
  side: "left" | "right";
  topRatio: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export const DEFAULT_POSITION: FloatingPosition = { side: "right", topRatio: 0.7 };

export function clampRatio(ratio: number): number {
  return Math.min(1, Math.max(0, ratio));
}

export function parsePosition(value: unknown): FloatingPosition {
  if (typeof value !== "object" || value === null) {
    return DEFAULT_POSITION;
  }
  const { side, topRatio } = value as Record<string, unknown>;
  const validSide = side === "left" || side === "right";
  if (!validSide || typeof topRatio !== "number" || !Number.isFinite(topRatio)) {
    return DEFAULT_POSITION;
  }
  return { side, topRatio: clampRatio(topRatio) };
}

// Ratio 0..1 spans the usable height between the top and bottom insets.
export function topInPx(
  position: FloatingPosition,
  viewportHeight: number,
  size: number,
  inset: number,
): number {
  const range = Math.max(0, viewportHeight - size - inset * 2);
  return inset + position.topRatio * range;
}

export function leftInPx(
  side: FloatingPosition["side"],
  viewportWidth: number,
  size: number,
  inset: number,
): number {
  return side === "left" ? inset : viewportWidth - size - inset;
}

// x, y are the button's centre.
export function snapFromPoint(
  x: number,
  y: number,
  viewport: Viewport,
  size: number,
  inset: number,
): FloatingPosition {
  const range = viewport.height - size - inset * 2;
  const topRatio = range > 0 ? clampRatio((y - size / 2 - inset) / range) : 0;
  return { side: x < viewport.width / 2 ? "left" : "right", topRatio };
}
