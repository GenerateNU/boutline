// PoolsSkeleton parks its search and filters under these, so what was set while loading stays.
export function poolDraftKeys(eventId: string) {
  return { search: `pool-search:${eventId}`, filters: `pool-filters:${eventId}` };
}

// The same for PoolStageResultsSkeleton.
export function poolStageResultDraftKeys(eventId: string) {
  return { search: `pool-stage-result-search:${eventId}`, filters: `pool-stage-result-filters:${eventId}` };
}
