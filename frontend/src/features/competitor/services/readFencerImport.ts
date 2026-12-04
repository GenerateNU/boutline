import { matchEventId, newFencerDraft, type EventOption, type FencerDraft } from "@/features/competitor/lib/fencer-draft";
import { listEventCompetitors } from "@/features/competitor/services/listEventCompetitors";
import { parseCompetitorImport } from "@/lib/competitor-import/parse-competitor-import";
import type { Competitor } from "@/types/competitor";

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

// Reads a registration CSV into drafts, plus who is already registered in the events they target.
// Invalid and in-file duplicate rows are counted in `skipped`; file-level problems throw.
export async function readFencerImport(
  file: File,
  { tournamentId, events, fixedEvent }: ImportScope,
): Promise<FencerImport> {
  const { rows } = await parseCompetitorImport(file);
  const drafts = rows
    .filter(({ status }) => status === "valid")
    .map(({ competitor }) => newFencerDraft(competitor, fixedEvent?.id ?? matchEventId(events, competitor.event)));
  const eventIds = [...new Set(drafts.map(({ eventId }) => eventId).filter(Boolean))];
  const registered = (await Promise.all(eventIds.map((id) => listEventCompetitors(tournamentId, id)))).flat();

  return { drafts, skipped: rows.length - drafts.length, registered };
}
