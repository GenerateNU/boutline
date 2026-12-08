"use client";

import { useSearchParams } from "next/navigation";
import { createContext, type Dispatch, type SetStateAction, useContext, useState } from "react";

import { loadingDraft, useLoadingDraft } from "@/lib/hooks/use-loading-draft";
import { readStringParam, toQuery } from "@/lib/search-params";

import { poolingSearchKey } from "../pool-draft-helpers";

type PoolingSearch = [string, Dispatch<SetStateAction<string>>];

const PoolingSearchContext = createContext<PoolingSearch | null>(null);

// Whatever's in the URL's ?q=, so back/reload restores it; a loading screen's draft (if any)
// wins over that, since it's what the user is mid-typing right now.
function useInitialPoolingSearch() {
  return readStringParam(toQuery(useSearchParams()), "q");
}

// Wraps the Pools tab page, so Pools and Pool Results share one search for as long as the page is
// open. A ?view switch keeps the page mounted; leaving the tab or opening a pool clears it, but
// the search itself lives in the URL, so going back restores it.
export function PoolingSearchProvider({ eventId, children }: { eventId: string; children: React.ReactNode }) {
  const initial = useInitialPoolingSearch();
  const search = useState(() => loadingDraft(poolingSearchKey(eventId), initial));

  return <PoolingSearchContext value={search}>{children}</PoolingSearchContext>;
}

// For the views: the page's shared search, or a search of their own when rendered on their own.
export function usePoolingSearch(eventId: string): PoolingSearch {
  const shared = useContext(PoolingSearchContext);
  const initial = useInitialPoolingSearch();
  const own = useState(() => loadingDraft(poolingSearchKey(eventId), initial));
  return shared ?? own;
}

// For the skeletons. A loading screen above the page (loading.tsx, the event shell) has no
// provider, so what's typed there is parked as a loading draft the provider starts from.
export function usePoolingSearchWhileLoading(eventId: string): PoolingSearch {
  const shared = useContext(PoolingSearchContext);
  const initial = useInitialPoolingSearch();
  const draft = useLoadingDraft(poolingSearchKey(eventId), initial);
  return shared ?? draft;
}
