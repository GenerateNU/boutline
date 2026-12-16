import { newPasswordProblem } from "./password-rules";

const WEAK = "Password must be at least 8 characters and include a letter and a number.";

describe("newPasswordProblem", () => {
  it.each([
    { name: "accepts 8 characters with a letter and a number", password: "abcdefg1", problem: null },
    { name: "accepts the seeded accounts' password", password: "password123", problem: null },
    { name: "counts characters, not bytes, for the minimum", password: "éééééé1é", problem: null },
    { name: "rejects 7 characters", password: "abcde12", problem: WEAK },
    { name: "rejects a password with no number", password: "abcdefgh", problem: WEAK },
    { name: "rejects a password with no letter", password: "12345678!", problem: WEAK },
    { name: "rejects an empty password", password: "", problem: WEAK },
    {
      name: "rejects over 72 bytes even under 72 characters",
      password: `${"é".repeat(40)}1`,
      problem: "Password must be at most 72 bytes.",
    },
  ])("$name", ({ password, problem }) => {
    expect(newPasswordProblem(password)).toBe(problem);
  });
});
