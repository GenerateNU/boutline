// The tableau loading screen parks its search and view under these, so they carry over.
export function tableauDraftKeys(eventId: string) {
  return { query: `tableau-query:${eventId}`, view: `tableau-view:${eventId}` };
}
