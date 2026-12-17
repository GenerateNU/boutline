const BRACKET_SIZES = [4, 8, 16, 32, 64];

export interface SuggestedPercent {
  size: number;
  percent: number;
}

// The largest whole percent whose rounded-up quota still fits the bracket: exact
// up to 100 fencers, with byes past that.
export function suggestedPercents(fencerCount: number): SuggestedPercent[] {
  return BRACKET_SIZES.filter((size) => size <= fencerCount)
    .map((size) => ({ size, percent: Math.floor((size * 100) / fencerCount) }))
    .filter(({ percent }) => percent >= 1);
}
