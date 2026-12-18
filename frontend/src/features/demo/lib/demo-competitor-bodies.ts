import { fencerCreateBody, newFencerDraft } from "@/features/competitor/lib/fencer-draft";
import type { CompetitorCreateBody } from "@/features/competitor/services/create-competitor";
import { DEMO_FENCERS } from "@/features/demo/lib/demo-fencers";

// The same bodies the Add Fencers import sends.
export function demoCompetitorBodies(eventId: string): CompetitorCreateBody[] {
  return DEMO_FENCERS.map((fencer) =>
    fencerCreateBody(newFencerDraft({ ...fencer, event: "" }, eventId)),
  );
}
