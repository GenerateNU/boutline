import { fencerCreateBody, newFencerDraft } from "@/lib/competitor/fencer-draft";
import type { CompetitorCreateBody } from "@/services/competitor/create-competitor";
import { DEMO_FENCERS } from "@/lib/demo/demo-fencers";

// The same bodies the Add Fencers import sends.
export function demoCompetitorBodies(eventId: string): CompetitorCreateBody[] {
  return DEMO_FENCERS.map((fencer) =>
    fencerCreateBody(newFencerDraft({ ...fencer, event: "" }, eventId)),
  );
}
