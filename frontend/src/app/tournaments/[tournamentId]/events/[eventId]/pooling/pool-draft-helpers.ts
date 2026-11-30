// The search Pools and Pool Results share. A loading screen parks it here, so what was typed while
// loading is where the page's PoolingSearchProvider starts.
export function poolingSearchKey(eventId: string) {
  return `pooling-search:${eventId}`;
}

// PoolsSkeleton parks its filters under these, so what was applied while loading stays.
export function poolDraftKeys(eventId: string) {
  return { filters: `pool-filters:${eventId}` };
}

// The same for PoolStageResultsSkeleton.
export function poolStageResultDraftKeys(eventId: string) {
  return { filters: `pool-stage-result-filters:${eventId}` };
}
