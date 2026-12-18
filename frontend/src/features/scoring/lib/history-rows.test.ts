import { ScoringHistoryEntry } from "@/features/scoring/types/scoring";

import { toHistoryRows } from "./history-rows";

const BASE: ScoringHistoryEntry = {
  id: 7,
  kind: "touch",
  competitor_id: "a",
  carded_competitor_id: null,
  points: 1,
  created_at: "2026-01-01T10:00:00Z",
  revoked_at: null,
  competitor_1_score: 3,
  competitor_2_score: 2,
};

describe("toHistoryRows", () => {
  it.each([
    { name: "a live touch", entry: BASE, fencerId: "a", revoked: false },
    { name: "a revoked touch", entry: { ...BASE, revoked_at: "2026-01-01T10:01:00Z" }, fencerId: "a", revoked: true },
    { name: "a double touch", entry: { ...BASE, kind: "double" as const }, fencerId: null, revoked: false },
  ])("maps $name", ({ entry, fencerId, revoked }) => {
    expect(toHistoryRows([entry])).toEqual([
      { key: "7", kind: entry.kind, fencerId, recordedAt: BASE.created_at, scores: [3, 2], revoked },
    ]);
  });
});
