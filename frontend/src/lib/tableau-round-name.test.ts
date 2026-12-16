import { tableauRoundName } from "./tableau-round-name";

describe("tableauRoundName", () => {
  it.each([
    { size: 2, want: { name: "Finals", boutName: "Final" } },
    { size: 4, want: { name: "Semi-finals", boutName: "Semi-final" } },
    { size: 8, want: { name: "Table of 8", boutName: "Table of 8" } },
  ])("names a round of $size", ({ size, want }) => {
    expect(tableauRoundName(size)).toEqual(want);
  });
});
