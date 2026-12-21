import { act, renderHook, waitFor } from "@testing-library/react";

import { ALICE, BEN, BOUT_ID, EVENT_ID, BackendOptions, REFEREE_ID, installBackend, settle } from "../fake-backend";

import { useMatchup } from "./use-matchup";
import { useScoreHistory } from "./use-score-history";
import { useScoringActions } from "./use-scoring-actions";

function useHarness() {
  const { history, refreshHistory } = useScoreHistory(BOUT_ID);
  const { matchup, scores, confirmed, setConfirmed, setBout } = useMatchup(BOUT_ID, EVENT_ID, refreshHistory);
  const queue = useScoringActions({ boutId: BOUT_ID, matchup, confirmed, setConfirmed, setBout, refreshHistory });
  return { history, matchup, scores, ...queue };
}

async function load(initial: Parameters<typeof installBackend>[0], options: BackendOptions = { status: "active" }) {
  const installed = installBackend(initial, options);
  const hook = renderHook(useHarness);
  await waitFor(() => expect(hook.result.current.matchup).not.toBeNull());
  return { ...installed, ...hook };
}

describe("useScoringActions", () => {
  it("saves a touch and refreshes the history, ignoring a second tap while it saves", async () => {
    const { result, live } = await load([]);

    act(() => {
      result.current.submit({ kind: "touch", competitorId: BEN.id });
      result.current.submit({ kind: "touch", competitorId: ALICE.id });
    });
    expect(result.current.pending).toEqual([{ kind: "touch", competitorId: BEN.id }]);
    await settle();

    expect(live().map((score) => score.competitor_id)).toEqual([BEN.id]);
    expect(result.current.scores.map((score) => score.competitor_id)).toEqual([BEN.id]);
    expect(result.current.history.map((entry) => entry.competitor_id)).toEqual([BEN.id]);
    expect(result.current.pending).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it.each([
    { name: "scrambled ids", ids: [2, 9, 4], revoked: 9 },
  ])("undo revokes the highest-id score with $name", async ({ ids, revoked }) => {
    const { result, backend } = await load(ids.map((id) => ({ id, competitor_id: ALICE.id, points: 1 })));

    act(() => result.current.submit({ kind: "undo" }));
    await settle();

    expect(backend.scores.filter((score) => score.revoked).map((score) => score.id)).toEqual([revoked]);
    expect(result.current.scores).toHaveLength(2);
    const revokedInHistory = result.current.history
      .filter((entry) => entry.revoked_at !== null)
      .map((entry) => entry.id);
    expect(result.current.history).toHaveLength(3);
    expect(revokedInHistory).toEqual([revoked]);
  });

  it("a failure reloads from the server and exposes the error", async () => {
    const { result, backend, live } = await load([{ id: 1, competitor_id: BEN.id, points: 1 }]);

    backend.failNextCreate = true;
    act(() => {
      result.current.submit({ kind: "touch", competitorId: ALICE.id });
    });
    await settle();

    expect(result.current.error).toBe("database unavailable");
    expect(result.current.pending).toEqual([]);
    expect(result.current.scores.map((score) => score.id)).toEqual([1]);
    expect(result.current.history.map((entry) => entry.id)).toEqual([1]);
    expect(live()).toHaveLength(1);
  });

  it("starts an upcoming bout", async () => {
    const { result, backend } = await load([], { status: "upcoming" });

    act(() => result.current.submit({ kind: "start" }));
    await settle();

    expect(backend.status).toBe("active");
    expect(result.current.matchup?.bout.status).toBe("active");
  });

  it("claims an unassigned upcoming bout, starts it, and scores as the claimer", async () => {
    const { result, backend, live } = await load([], { status: "upcoming", refereeId: null });

    act(() => result.current.submit({ kind: "start" }));
    await settle();

    expect(backend.refereeId).toBe(REFEREE_ID);
    expect(backend.status).toBe("active");
    expect(result.current.matchup?.bout.referee_id).toBe(REFEREE_ID);

    act(() => result.current.submit({ kind: "touch", competitorId: ALICE.id }));
    await settle();

    expect(live()[0].created_by).toBe(REFEREE_ID);
  });

  it.each([
    { name: "touch", action: { kind: "touch", competitorId: ALICE.id } as const },
    { name: "undo", action: { kind: "undo" } as const },
  ])("a $name on a bout with no referee saves nothing", async ({ action }) => {
    const { result, backend, live } = await load([{ id: 1, competitor_id: BEN.id, points: 1 }], {
      status: "active",
      refereeId: null,
    });

    act(() => result.current.submit(action));
    await settle();

    expect(live()).toHaveLength(1);
    expect(backend.scores.filter((score) => score.revoked)).toEqual([]);
    expect(result.current.pending).toEqual([]);
  });

  it("shows the refusal when another referee claimed the bout first", async () => {
    const { result, backend } = await load([], { status: "upcoming", refereeId: null });

    backend.refereeId = "other-referee";
    act(() => result.current.submit({ kind: "start" }));
    await settle();

    expect(result.current.error).toBe("only an upcoming bout with no other referee can be claimed");
    expect(backend.status).toBe("upcoming");
    expect(result.current.matchup?.bout.referee_id).toBe("other-referee");
  });

  it("ends an active bout", async () => {
    const { result, backend } = await load([{ id: 1, competitor_id: ALICE.id, points: 1 }]);

    act(() => result.current.submit({ kind: "end" }));
    await settle();

    expect(backend.status).toBe("ended");
    expect(result.current.matchup?.bout.status).toBe("ended");
    expect(result.current.error).toBeNull();
  });

  it("surfaces an end failure and keeps the bout active", async () => {
    const { result, backend } = await load([{ id: 1, competitor_id: ALICE.id, points: 1 }]);

    backend.failNextEnd = true;
    act(() => result.current.submit({ kind: "end" }));
    await settle();

    expect(result.current.error).toBe("could not end bout");
    expect(result.current.matchup?.bout.status).toBe("active");
    expect(backend.status).toBe("active");
  });

  it("saves a double touch as two rows and one undo removes both", async () => {
    const { result, backend, live } = await load([{ id: 1, competitor_id: ALICE.id, points: 1 }], {
      status: "active",
      weapon: "epee",
    });

    act(() => result.current.submit({ kind: "double" }));
    await settle();

    expect(live().map((score) => score.kind)).toEqual(["touch", "double", "double"]);
    expect(result.current.scores.map((score) => score.id)).toEqual([1, 2, 3]);
    expect(result.current.history.map((entry) => entry.kind)).toEqual(["double", "touch"]);

    act(() => result.current.submit({ kind: "undo" }));
    await settle();

    expect(backend.scores.filter((score) => score.revoked).map((score) => score.id)).toEqual([2, 3]);
    expect(result.current.scores.map((score) => score.id)).toEqual([1]);
  });

  describe("overtime", () => {
    const TIED = [
      { id: 1, competitor_id: ALICE.id, points: 1 },
      { id: 2, competitor_id: BEN.id, points: 1 },
    ];

    it("starts overtime, storing the advantage fencer and listing it in the history", async () => {
      const { result, backend } = await load(TIED, { status: "active", advantageId: BEN.id });

      act(() => result.current.submit({ kind: "overtime" }));
      await settle();

      expect(backend.overtimeStartedAt).not.toBeNull();
      expect(result.current.matchup?.bout.advantage_competitor_id).toBe(BEN.id);
      expect(result.current.matchup?.bout.overtime_started_at).toBe(backend.overtimeStartedAt);
      expect(result.current.history.map((entry) => [entry.kind, entry.competitor_id])).toEqual([
        ["overtime", BEN.id],
        ["touch", BEN.id],
        ["touch", ALICE.id],
      ]);
      expect(result.current.error).toBeNull();
    });

    it("shows the server's refusal when the score isn't tied", async () => {
      const { result, backend } = await load([{ id: 1, competitor_id: ALICE.id, points: 1 }]);

      act(() => result.current.submit({ kind: "overtime" }));
      await settle();

      expect(result.current.error).toBe("overtime is only for a tied score");
      expect(backend.overtimeStartedAt).toBeNull();
    });

    it("refuses to undo a touch from before overtime", async () => {
      const { result, backend } = await load(TIED, { status: "active" });
      act(() => result.current.submit({ kind: "overtime" }));
      await settle();

      act(() => result.current.submit({ kind: "undo" }));
      await settle();

      expect(result.current.error).toBe("touches from before overtime can't be changed");
      expect(backend.scores.some((score) => score.revoked)).toBe(false);
    });

    it("undoes an overtime touch", async () => {
      const { result, backend } = await load(TIED, { status: "active" });
      act(() => result.current.submit({ kind: "overtime" }));
      await settle();
      act(() => result.current.submit({ kind: "touch", competitorId: ALICE.id }));
      await settle();

      act(() => result.current.submit({ kind: "undo" }));
      await settle();

      expect(result.current.error).toBeNull();
      expect(backend.scores.filter((score) => score.revoked).map((score) => score.id)).toEqual([3]);
    });
  });
});
