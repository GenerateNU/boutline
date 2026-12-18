import { matchEventId, newFencerDraft, type EventOption, type FencerDraft } from "@/features/competitor/lib/fencer-draft";
import { listEventCompetitors } from "@/features/competitor/services/list-event-competitors";
import { parseCompetitorImport } from "@/features/competitor/lib/parse-competitor-import";
import type { Competitor } from "@/features/competitor/types/competitor";

export interface FencerImport {
  drafts: FencerDraft[];
  skipped: number;
  registered: Competitor[];
}

interface ImportScope {
  tournamentId: string;
  events: EventOption[];
  // Sends every row to this event, ignoring the Event column.
  fixedEvent?: EventOption;
}

// Invalid and in-file duplicate rows count as skipped; a bad file throws.
export async function readFencerImport(
  file: File,
  { tournamentId, events, fixedEvent }: ImportScope,
): Promise<FencerImport> {
  const { rows } = await parseCompetitorImport(file);
  const drafts = rows
    .filter(({ status }) => status === "valid")
    .map(({ competitor }) => newFencerDraft(competitor, fixedEvent?.id ?? matchEventId(events, competitor.event)));
  const registered = await listRegisteredFencers(tournamentId, drafts);

  return { drafts, skipped: rows.length - drafts.length, registered };
}

export async function listRegisteredFencers(tournamentId: string, drafts: FencerDraft[]): Promise<Competitor[]> {
  const eventIds = [...new Set(drafts.map(({ eventId }) => eventId).filter(Boolean))];
  return (await Promise.all(eventIds.map((id) => listEventCompetitors(tournamentId, id)))).flat();
}
