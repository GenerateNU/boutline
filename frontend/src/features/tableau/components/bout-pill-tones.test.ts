import type { TableauBout } from "@/features/tableau/types/tableau";
import { pillTones } from "./bout-pill-tones";

const fencer = (id: string) => ({ id, firstName: id, lastName: "Fencer", club: "Club", seed: 1 });

function bout(status: TableauBout["status"], winnerId?: string): TableauBout {
  return { id: "b", number: 1, status, top: fencer("t"), bottom: fencer("b"), topScore: 5, bottomScore: 5, winnerId };
}

describe("pillTones", () => {
  it.each([
    ["an ended bout won by the top fencer", bout("ended", "t"), ["winner", "neutral"]],
    ["a tied bout won on advantage by the bottom fencer", bout("ended", "b"), ["neutral", "winner"]],
    ["an ended bout with no winner", bout("ended"), ["neutral", "neutral"]],
    ["an active bout", bout("active"), ["mint", "blue"]],
    ["an upcoming bout", bout("upcoming"), ["neutral", "neutral"]],
  ])("tones %s", (_name, testBout, expected) => {
    expect(pillTones(testBout)).toEqual(expected);
  });
});
