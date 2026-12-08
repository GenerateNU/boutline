import { tournamentIdFromPath } from "@/features/demo/lib/tournament-id-from-path";

const ID = "0b7e1a52-3c44-4f0a-9d21-6a8f5c1e7b90";

describe("tournamentIdFromPath", () => {
  it.each([
    { path: `/tournaments/${ID}/events/e1/pooling`, expected: ID },
    { path: `/tournaments/${ID}`, expected: ID },
    { path: `/admin/tournaments/${ID}`, expected: ID },
    { path: `/admin/tournaments/${ID}/settings`, expected: ID },
    { path: "/admin/tournaments/new", expected: null },
    { path: "/tournaments/not-a-uuid/events", expected: null },
    { path: "/settings", expected: null },
    { path: "/", expected: null },
  ])("$path -> $expected", ({ path, expected }) => {
    expect(tournamentIdFromPath(path)).toBe(expected);
  });
});
