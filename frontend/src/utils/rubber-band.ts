// Apple's UIScrollView overscroll curve. It follows the finger closely at first and
// flattens toward `dimension`, so a drag past the edge never travels a full page.
const RUBBER_BAND_COEFFICIENT = 0.55;

export function rubberBand(distance: number, dimension: number) {
  const stretch = 1 - 1 / ((Math.abs(distance) * RUBBER_BAND_COEFFICIENT) / dimension + 1);
  return Math.sign(distance) * stretch * dimension;
}
