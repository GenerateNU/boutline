// Pools and Pool Results share one search, kept in session storage so the view switched to
// starts from it. Their skeletons use the same key, so a search typed while loading carries over.
export function poolingSearchKey(eventId: string) {
  return `boutline:pooling-search:${eventId}`;
}

// PoolsSkeleton parks its filters under these, so what was applied while loading stays.
export function poolDraftKeys(eventId: string) {
  return { filters: `pool-filters:${eventId}` };
}

// The same for PoolStageResultsSkeleton.
export function poolStageResultDraftKeys(eventId: string) {
  return { filters: `pool-stage-result-filters:${eventId}` };
}
