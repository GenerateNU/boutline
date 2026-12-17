import { DirectElimination, DirectEliminationStatus } from "@/features/direct-elimination/types/direct-elimination";

import { hasTableauBegun } from "./has-tableau-begun";

function directElimination(status: DirectEliminationStatus): DirectElimination {
  return {
    id: "de1",
    status,
    event_id: "e1",
    started_at: null,
    completed_at: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

describe("hasTableauBegun", () => {
  it.each([
    { name: "no direct elimination", input: null, expected: false },
    { name: "an upcoming one", input: directElimination("upcoming"), expected: false },
    { name: "an active one", input: directElimination("active"), expected: true },
    { name: "an ended one", input: directElimination("ended"), expected: true },
  ])("is $expected for $name", ({ input, expected }) => {
    expect(hasTableauBegun(input)).toBe(expected);
  });
});
