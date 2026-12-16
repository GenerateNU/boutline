// Spellings a registration export might use for each gender POST /competitors
// accepts. A Map, so a cell like "constructor" can't reach Object.prototype.
const GENDER_SPELLINGS = new Map([
  ["f", "F"],
  ["female", "F"],
  ["w", "F"],
  ["woman", "F"],
  ["women", "F"],
  ["m", "M"],
  ["male", "M"],
  ["man", "M"],
  ["men", "M"],
  ["o", "O"],
  ["other", "O"],
]);

// Anything unrecognized becomes "", since the API would reject it.
export function normalizeGender(value: string): string {
  return GENDER_SPELLINGS.get(value.trim().toLowerCase()) ?? "";
}
