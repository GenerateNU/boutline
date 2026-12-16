import { act } from "@testing-library/react";

import { EventWeapon } from "@/features/event/types/event";
import { BoutStatus, RefereeMode } from "@/types/bout";
import { ScoringKind } from "@/types/scoring";

export const BOUT_ID = "b0000000-0000-4000-8000-000000000000";
export const EVENT_ID = "e0000000-0000-4000-8000-000000000000";
export const REFEREE_ID = "r0000000-0000-4000-8000-000000000000";
export const ALICE = { id: "c1", firstName: "Alice", lastName: "Chen", team: "Boston FC" };
export const BEN = { id: "c2", firstName: "Ben", lastName: "Ortiz", team: "" };
export const RECORDED_AT = "2026-10-14T12:00:00Z";
export const OVERTIME_AT = "2026-10-14T12:30:00Z";
const OVERTIME_TOUCH_AT = "2026-10-14T12:31:00Z";

export interface StoredScore {
  id: number;
  kind: ScoringKind;
  competitor_id: string;
  carded_competitor_id: string | null;
  points: number;
  pair_id: string | null;
  revoked: boolean;
  created_at: string;
  created_by?: string;
}

export interface FakeBackend {
  scores: StoredScore[];
  status: BoutStatus;
  clockElapsedMs: number;
  refereeMode: RefereeMode | null;
  clockRecordedAt: string | null;
  failNextClock: boolean;
  refereeId: string | null;
  failNextCreate: boolean;
  failNextEnd: boolean;
  overtimeStartedAt: string | null;
  advantageId: string | null;
  // While set, history responses wait for it, to mimic a slow history fetch.
  historyGate: Promise<void> | null;
}

export interface BackendOptions {
  refereeId?: string | null;
  status?: BoutStatus;
  clockElapsedMs?: number;
  refereeMode?: RefereeMode | null;
  weapon?: EventWeapon;
  // Who the server draws for advantage when overtime starts; competitor 1 by default.
  advantageId?: string;
}

export function reply(status: number, body: unknown) {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

// Mirrors the scoring routes closely enough to check what the referee sees
// against what the server ended up storing.
export function installBackend(
  initial: (Pick<StoredScore, "id" | "competitor_id" | "points"> &
    Partial<Pick<StoredScore, "kind" | "carded_competitor_id" | "pair_id">>)[],
  { refereeId = REFEREE_ID, status = "active", clockElapsedMs = 0, refereeMode = null, weapon = "foil", advantageId = ALICE.id }: BackendOptions = {},
) {
  const backend: FakeBackend = {
    scores: initial.map((score) => ({
      kind: "touch" as const,
      carded_competitor_id: null,
      pair_id: null,
      ...score,
      revoked: false,
      created_at: RECORDED_AT,
    })),
    status,
    clockElapsedMs,
    refereeMode,
    clockRecordedAt: null,
    failNextClock: false,
    refereeId,
    failNextCreate: false,
    failNextEnd: false,
    overtimeStartedAt: null,
    advantageId: null,
    historyGate: null,
  };
  const boutBody = () => ({
    id: BOUT_ID,
    referee_id: backend.refereeId,
    competitor_1_id: ALICE.id,
    competitor_2_id: BEN.id,
    points_to_win: 5,
    time_limit_seconds: 180,
    clock_elapsed_ms: backend.clockElapsedMs,
    referee_mode: backend.refereeMode,
    status: backend.status,
    overtime_started_at: backend.overtimeStartedAt,
    advantage_competitor_id: backend.advantageId,
  });
  const live = () => backend.scores.filter((score) => !score.revoked);
  const createdAt = () => (backend.overtimeStartedAt ? OVERTIME_TOUCH_AT : RECORDED_AT);
  const totals = () => {
    const sum = (competitorId: string) =>
      live()
        .filter((score) => score.competitor_id === competitorId)
        .reduce((total, score) => total + score.points, 0);
    return [sum(ALICE.id), sum(BEN.id)] as const;
  };

  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    // Like the real API, which takes the scorer and revoker from the session and
    // refuses a body that names one.
    if (body && ("created_by" in body || "revoked_by" in body)) {
      return reply(422, { detail: "validation failed (body: unexpected property)" });
    }

    if (url === `/api/v1/bouts/${BOUT_ID}`) {
      return reply(200, boutBody());
    }
    if (url === `/api/v1/bouts/${BOUT_ID}/claim`) {
      if (backend.status !== "upcoming" || (backend.refereeId && backend.refereeId !== REFEREE_ID)) {
        return reply(409, { detail: "only an upcoming bout with no other referee can be claimed" });
      }
      // REFEREE_ID stands in for the signed-in caller.
      backend.refereeId = REFEREE_ID;
      return reply(200, boutBody());
    }
    if (url === `/api/v1/bouts/${BOUT_ID}/start`) {
      if (backend.status !== "upcoming") {
        return reply(409, { detail: "only an upcoming bout can be started" });
      }
      if (!backend.refereeId) {
        return reply(409, { detail: "a bout needs a referee to start" });
      }
      backend.status = "active";
      return reply(200, boutBody());
    }
    if (url === `/api/v1/bouts/${BOUT_ID}/end`) {
      if (backend.failNextEnd) {
        backend.failNextEnd = false;
        return reply(500, { detail: "could not end bout" });
      }
      if (backend.status !== "active") {
        return reply(409, { detail: "only an active bout can be ended" });
      }
      backend.status = "ended";
      return reply(200, boutBody());
    }
    if (url === `/api/v1/bouts/${BOUT_ID}/overtime` && init?.method === "POST") {
      if (backend.status !== "active") {
        return reply(409, { detail: "overtime can only start while the bout is active" });
      }
      if (backend.refereeMode === "result") {
        return reply(409, { detail: "a bout entered as a final score has no overtime" });
      }
      const [alice, ben] = totals();
      if (alice !== ben) {
        return reply(409, { detail: "overtime is only for a tied score" });
      }
      if (backend.refereeMode === "timed" && backend.clockElapsedMs < 180_000) {
        return reply(409, { detail: "overtime starts once the bout's time has run out" });
      }
      if (!backend.overtimeStartedAt) {
        backend.overtimeStartedAt = OVERTIME_AT;
        backend.advantageId = advantageId;
        backend.clockElapsedMs = 0;
      }
      return reply(200, boutBody());
    }
    if (url === `/api/v1/bouts/${BOUT_ID}/clock` && init?.method === "PUT") {
      if (backend.failNextClock) {
        backend.failNextClock = false;
        return reply(500, { detail: "could not save clock" });
      }
      if (backend.status !== "active") {
        return reply(409, { detail: "only an active bout's clock can be saved" });
      }
      // Like the server, the latest reading wins and an older one is ignored.
      if (backend.clockRecordedAt === null || Date.parse(backend.clockRecordedAt) < Date.parse(body.recorded_at)) {
        backend.clockElapsedMs = body.elapsed_ms;
        backend.clockRecordedAt = body.recorded_at;
      }
      return reply(200, boutBody());
    }
    if (url === `/api/v1/events/${EVENT_ID}`) {
      return reply(200, { id: EVENT_ID, weapon });
    }
    if (url === "/api/v1/bouts/p1" || url.startsWith("/api/v1/scoring/match/p1")) {
      return reply(422, {
        detail: "validation failed",
        errors: [{ location: "path.id", message: "expected string to be RFC 4122 uuid", value: "p1" }],
      });
    }
    if (url === `/api/v1/competitors/${ALICE.id}`) {
      return reply(200, ALICE);
    }
    if (url === `/api/v1/competitors/${BEN.id}`) {
      return reply(200, BEN);
    }
    if (url.startsWith(`/api/v1/scoring/match/${BOUT_ID}/history`)) {
      await backend.historyGate;
      let running: [number, number] = [0, 0];
      // Like the real endpoint: a revoked touch shows the score it produced, but later touches skip it.
      const seenPairs = new Set<string>();
      // Like the server, a double touch's two rows are one entry, led by competitor 1's row.
      const entries = [...backend.scores].sort((a, b) => a.id - b.id).filter((score) => {
        if (!score.pair_id) {
          return true;
        }
        const seen = seenPairs.has(score.pair_id);
        seenPairs.add(score.pair_id);
        return !seen;
      });
      const data = entries.map((score) => {
        const scored: [number, number] = [...running];
        if (score.kind === "double") {
          scored[0] += 1;
          scored[1] += 1;
        } else {
          scored[score.competitor_id === ALICE.id ? 0 : 1] += score.points;
        }
        if (!score.revoked) {
          running = scored;
        }
        return {
          id: score.id,
          kind: score.kind as ScoringKind | "overtime",
          competitor_id: score.competitor_id,
          carded_competitor_id: score.carded_competitor_id,
          points: score.points,
          created_at: score.created_at,
          revoked_at: score.revoked ? RECORDED_AT : null,
          competitor_1_score: scored[0],
          competitor_2_score: scored[1],
        };
      });
      if (backend.overtimeStartedAt) {
        // Placed by time among the rows, so it sits right after the last pre-overtime one.
        const at = data.filter((entry) => Date.parse(entry.created_at) <= Date.parse(OVERTIME_AT)).length;
        const before = data.slice(0, at).filter((entry) => entry.revoked_at === null).at(-1);
        data.splice(at, 0, {
          id: 0,
          kind: "overtime",
          competitor_id: backend.advantageId ?? "",
          carded_competitor_id: null,
          points: 0,
          created_at: OVERTIME_AT,
          revoked_at: null,
          competitor_1_score: before?.competitor_1_score ?? 0,
          competitor_2_score: before?.competitor_2_score ?? 0,
        });
      }
      return reply(200, { data: data.reverse() });
    }
    if (url.startsWith(`/api/v1/scoring/match/${BOUT_ID}`)) {
      // The real endpoint returns newest first.
      return reply(200, { data: [...live()].reverse() });
    }
    if (url === "/api/v1/scoring/double-touch" && init?.method === "POST") {
      if (weapon !== "epee") {
        return reply(400, { detail: "a double touch is only allowed in épée" });
      }
      if (backend.overtimeStartedAt) {
        return reply(409, { detail: "no double touches in overtime" });
      }
      const [alice, ben] = totals();
      // The fake bout always plays to 5.
      if (alice === 4 && ben === 4) {
        return reply(409, { detail: `a double touch at ${alice}-${ben} is annulled: both fencers can't win` });
      }
      const pairId = `pair-${backend.scores.length + 1}`;
      const firstId = Math.max(0, ...backend.scores.map((score) => score.id)) + 1;
      const rows: StoredScore[] = [ALICE.id, BEN.id].map((competitorId, index) => ({
        id: firstId + index,
        kind: "double",
        competitor_id: competitorId,
        carded_competitor_id: null,
        created_by: REFEREE_ID,
        points: 1,
        pair_id: pairId,
        revoked: false,
        created_at: createdAt(),
      }));
      backend.scores.push(...rows);
      return reply(201, { data: rows, total: 2, limit: 2, offset: 0 });
    }
    if (url === "/api/v1/scoring" && init?.method === "POST") {
      if (backend.failNextCreate) {
        backend.failNextCreate = false;
        return reply(500, { detail: "database unavailable" });
      }
      const carded: string | null = body.carded_competitor_id ?? null;
      const priorCard = live().some((score) => score.carded_competitor_id !== null && score.carded_competitor_id === carded);
      const kind: ScoringKind = body.kind === "yellow" && priorCard ? "yellow_red" : (body.kind ?? "touch");
      const opponent = carded === ALICE.id ? BEN.id : ALICE.id;
      const created = {
        id: Math.max(0, ...backend.scores.map((score) => score.id)) + 1,
        kind,
        competitor_id: kind === "touch" ? body.competitor_id : kind === "yellow" ? carded : opponent,
        carded_competitor_id: carded,
        created_by: REFEREE_ID,
        points: kind === "yellow" ? 0 : 1,
        pair_id: null,
        revoked: false,
        created_at: createdAt(),
      };
      backend.scores.push(created);
      return reply(201, created);
    }
    const revoke = url.match(/^\/api\/v1\/scoring\/(\d+)\/revoke$/);
    if (revoke) {
      const target = backend.scores.find((score) => score.id === Number(revoke[1]));
      if (!target || target.revoked) {
        return reply(409, { detail: "score has already been revoked" });
      }
      if (backend.overtimeStartedAt && Date.parse(target.created_at) <= Date.parse(backend.overtimeStartedAt)) {
        return reply(409, { detail: "touches from before overtime can't be changed" });
      }
      for (const score of backend.scores) {
        if (score === target || (target.pair_id && score.pair_id === target.pair_id)) {
          score.revoked = true;
        }
      }
      return reply(200, target);
    }
    return reply(404, { detail: "not found" });
  }) as typeof fetch;

  return { backend, live };
}

export async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
