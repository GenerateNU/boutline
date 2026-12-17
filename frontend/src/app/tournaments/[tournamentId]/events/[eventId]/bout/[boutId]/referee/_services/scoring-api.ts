import { TournamentEvent } from "@/features/event/types/event";
import { apiRequest } from "@/services/api-request";
import { Bout } from "@/features/bout/types/bout";
import { Competitor } from "@/features/competitor/types/competitor";
import { CardKind, Scoring, ScoringHistoryResponse } from "@/features/scoring/types/scoring";

import { Matchup } from "../_types/matchup";

export function getBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}`);
}

export function startBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}/start`, { method: "POST" });
}

export function claimBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}/claim`, { method: "POST" });
}

export function endBout(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}/end`, { method: "POST" });
}

export function startOvertime(boutId: string) {
  return apiRequest<Bout>(`/bouts/${boutId}/overtime`, { method: "POST" });
}

export function saveBoutClock(boutId: string, elapsedMs: number, recordedAt: number) {
  return apiRequest<Bout>(`/bouts/${boutId}/clock`, {
    method: "PUT",
    body: JSON.stringify({ elapsed_ms: Math.round(elapsedMs), recorded_at: new Date(recordedAt).toISOString() }),
  });
}

export function getCompetitor(competitorId: string) {
  return apiRequest<Competitor>(`/competitors/${competitorId}`);
}

export function getEvent(eventId: string) {
  return apiRequest<TournamentEvent>(`/events/${eventId}`);
}

export async function getMatchup(boutId: string, eventId: string): Promise<Matchup> {
  const [bout, event] = await Promise.all([getBout(boutId), getEvent(eventId)]);
  const competitors = await Promise.all([
    getCompetitor(bout.competitor_1_id),
    getCompetitor(bout.competitor_2_id),
  ]);
  return { bout, competitors, weapon: event.weapon };
}

// A bout has at most a few dozen live touches, so one maximum-size page holds all of them.
export async function listScoring(boutId: string) {
  const { data } = await apiRequest<{ data: Scoring[] }>(`/scoring/match/${boutId}?limit=100`);
  return data;
}

export async function getScoringHistory(boutId: string) {
  const { data } = await apiRequest<ScoringHistoryResponse>(`/scoring/match/${boutId}/history`);
  return data;
}

export function createScoring(boutId: string, competitorId: string, createdBy: string) {
  return apiRequest<Scoring>("/scoring", {
    method: "POST",
    body: JSON.stringify({ bout_id: boutId, competitor_id: competitorId, created_by: createdBy }),
  });
}

export async function createDoubleTouch(boutId: string, createdBy: string) {
  const { data } = await apiRequest<{ data: Scoring[] }>("/scoring/double-touch", {
    method: "POST",
    body: JSON.stringify({ bout_id: boutId, created_by: createdBy }),
  });
  return data;
}

export function createCard(boutId: string, card: CardKind, cardedId: string, createdBy: string) {
  return apiRequest<Scoring>("/scoring", {
    method: "POST",
    body: JSON.stringify({ bout_id: boutId, kind: card, carded_competitor_id: cardedId, created_by: createdBy }),
  });
}

export function revokeScoring(scoringId: number, revokedBy: string) {
  return apiRequest<Scoring>(`/scoring/${scoringId}/revoke`, {
    method: "POST",
    body: JSON.stringify({ revoked_by: revokedBy }),
  });
}
