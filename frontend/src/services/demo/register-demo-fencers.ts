import { checkInCompetitors } from "@/services/competitor/check-in-competitors";
import { createCompetitors } from "@/services/competitor/create-competitors";
import { demoCompetitorBodies } from "@/lib/demo/demo-competitor-bodies";
import { DEMO_FENCERS } from "@/lib/demo/demo-fencers";
import type { EventListResult } from "@/types/event";
import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";

// Four are left unchecked for the live check-in demo.
const CHECKED_IN_PER_EVENT = 20;
const CHECK_IN_NUMBERS = new Set(DEMO_FENCERS.slice(0, CHECKED_IN_PER_EVENT).map((fencer) => fencer.memberNumber));

export interface DemoFencerRegistration {
  registered: number;
  failed: number;
  checkedIn: number;
  checkInFailed: boolean;
}

export async function registerDemoFencers(tournamentId: string): Promise<DemoFencerRegistration> {
  const events = await apiRequest<EventListResult>(`/events?${toSearchParams({ tournament_id: tournamentId, limit: 100 })}`);
  const { created, failed } = await createCompetitors(tournamentId, events.data.flatMap((event) => demoCompetitorBodies(event.id)));
  const toCheckIn = created.filter((competitor) => CHECK_IN_NUMBERS.has(competitor.memberNumber ?? ""));
  const registration = { registered: created.length, failed: failed.length };
  try {
    const { succeeded } = await checkInCompetitors(tournamentId, toCheckIn.map(({ id }) => id), true);
    return { ...registration, checkedIn: succeeded.length, checkInFailed: false };
  } catch {
    // The fencers stay registered; only check-in is left to do by hand.
    return { ...registration, checkedIn: 0, checkInFailed: true };
  }
}
