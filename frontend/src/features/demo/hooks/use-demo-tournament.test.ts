import { renderHook, waitFor } from "@testing-library/react";

import { getDemoTournament } from "@/features/demo/services/get-demo-tournament";
import { DemoTournamentState } from "@/features/demo/types/demo";

import { useDemoTournament } from "./use-demo-tournament";

jest.mock("../services/get-demo-tournament", () => ({ getDemoTournament: jest.fn() }));

const STATE: DemoTournamentState = {
  tournament_id: "t1",
  event_id: "e1",
  code: "K7N3PX",
  name: "Demo · Pools underway · K7N3PX",
  referee_email: "jordan.lee@boutline.dev",
  created_at: "2026-12-08T00:00:00Z",
  stage: "pools",
  focus: { pool_id: "p1", bout_id: "b1" },
  can_reset: true,
};

describe("useDemoTournament", () => {
  it("starts from loading again when the sheet reopens", async () => {
    jest.mocked(getDemoTournament).mockResolvedValue(STATE);
    const { result, rerender } = renderHook(({ open }) => useDemoTournament("t1", open), {
      initialProps: { open: true },
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));

    rerender({ open: false });
    expect(result.current.status).toBe("idle");

    rerender({ open: true });
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
  });
});
