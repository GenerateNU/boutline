import {
  DEFAULT_POSITION,
  clampRatio,
  leftInPx,
  parsePosition,
  snapFromPoint,
  topInPx,
} from "./floating-position";

const VIEWPORT = { width: 400, height: 800 };

describe("parsePosition", () => {
  it.each([
    ["valid", { side: "left", topRatio: 0.25 }, { side: "left", topRatio: 0.25 }],
    ["out-of-range ratio", { side: "right", topRatio: 4 }, { side: "right", topRatio: 1 }],
    ["bad side", { side: "top", topRatio: 0.2 }, DEFAULT_POSITION],
    ["string ratio", { side: "left", topRatio: "0.2" }, DEFAULT_POSITION],
    ["NaN ratio", { side: "left", topRatio: NaN }, DEFAULT_POSITION],
    ["null", null, DEFAULT_POSITION],
    ["string", "left", DEFAULT_POSITION],
  ])("%s", (_name, input, expected) => {
    expect(parsePosition(input)).toEqual(expected);
  });
});

describe("clampRatio", () => {
  it.each([
    [-1, 0],
    [0.4, 0.4],
    [2, 1],
  ])("%s -> %s", (input, expected) => {
    expect(clampRatio(input)).toBe(expected);
  });
});

describe("topInPx", () => {
  it.each([
    [0, 16],
    [1, 800 - 48 - 16],
    [0.5, 400 - 24],
  ])("ratio %s -> %s px", (topRatio, expected) => {
    expect(topInPx({ side: "right", topRatio }, 800, 48, 16)).toBe(expected);
  });
});

describe("leftInPx", () => {
  it("insets from the chosen side", () => {
    expect(leftInPx("left", 400, 48, 16)).toBe(16);
    expect(leftInPx("right", 400, 48, 16)).toBe(336);
  });
});

describe("snapFromPoint", () => {
  it.each([
    ["left half", 50, 400, "left"],
    ["right half", 350, 400, "right"],
  ])("%s picks the nearer side", (_name, x, y, side) => {
    expect(snapFromPoint(x, y, VIEWPORT, 48, 16).side).toBe(side);
  });

  it("clamps the ratio at both ends", () => {
    expect(snapFromPoint(50, -100, VIEWPORT, 48, 16).topRatio).toBe(0);
    expect(snapFromPoint(50, 5000, VIEWPORT, 48, 16).topRatio).toBe(1);
  });

  it("round-trips with topInPx", () => {
    const position = { side: "left" as const, topRatio: 0.3 };
    const centreY = topInPx(position, 800, 48, 16) + 24;
    expect(snapFromPoint(30, centreY, VIEWPORT, 48, 16).topRatio).toBeCloseTo(0.3);
  });
});
