"use client";

import { createContext, type Dispatch, type SetStateAction, useContext, useState } from "react";

import { loadingDraft, useLoadingDraft } from "@/hooks/use-loading-draft";

import { poolingSearchKey } from "@/features/pool/lib/pool-draft-helpers";

type PoolingSearch = [string, Dispatch<SetStateAction<string>>];

const PoolingSearchContext = createContext<PoolingSearch | null>(null);

// Wraps the Pools tab page, so Pools and Pool Results share one search for as long as the page is
// open. A ?view switch keeps the page mounted; leaving the tab or opening a pool clears it.
export function PoolingSearchProvider({ eventId, children }: { eventId: string; children: React.ReactNode }) {
  const search = useState(() => loadingDraft(poolingSearchKey(eventId), ""));

  return <PoolingSearchContext value={search}>{children}</PoolingSearchContext>;
}

// For the views: the page's shared search, or a search of their own when rendered on their own.
export function usePoolingSearch(eventId: string): PoolingSearch {
  const shared = useContext(PoolingSearchContext);
  const own = useState(() => loadingDraft(poolingSearchKey(eventId), ""));
  return shared ?? own;
}

// For the skeletons. A loading screen above the page (loading.tsx, the event shell) has no
// provider, so what's typed there is parked as a loading draft the provider starts from.
export function usePoolingSearchWhileLoading(eventId: string): PoolingSearch {
  const shared = useContext(PoolingSearchContext);
  const draft = useLoadingDraft(poolingSearchKey(eventId), "");
  return shared ?? draft;
}
