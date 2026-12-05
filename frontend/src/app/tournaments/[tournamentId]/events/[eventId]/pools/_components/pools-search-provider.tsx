"use client";

import { createContext, type Dispatch, type SetStateAction, useContext, useState } from "react";

import { loadingDraft, useLoadingDraft } from "@/lib/hooks/use-loading-draft";

import { poolsSearchKey } from "../pool-draft-helpers";

type PoolsSearch = [string, Dispatch<SetStateAction<string>>];

const PoolsSearchContext = createContext<PoolsSearch | null>(null);

// Wraps the Pools tab page, so Pools and Pool Results share one search for as long as the page is
// open. A ?view switch keeps the page mounted; leaving the tab or opening a pool clears it.
export function PoolsSearchProvider({ eventId, children }: { eventId: string; children: React.ReactNode }) {
  const search = useState(() => loadingDraft(poolsSearchKey(eventId), ""));

  return <PoolsSearchContext value={search}>{children}</PoolsSearchContext>;
}

// For the views: the page's shared search, or a search of their own when rendered on their own.
export function usePoolsSearch(eventId: string): PoolsSearch {
  const shared = useContext(PoolsSearchContext);
  const own = useState(() => loadingDraft(poolsSearchKey(eventId), ""));
  return shared ?? own;
}

// For the skeletons. A loading screen above the page (loading.tsx, the event shell) has no
// provider, so what's typed there is parked as a loading draft the provider starts from.
export function usePoolsSearchWhileLoading(eventId: string): PoolsSearch {
  const shared = useContext(PoolsSearchContext);
  const draft = useLoadingDraft(poolsSearchKey(eventId), "");
  return shared ?? draft;
}
