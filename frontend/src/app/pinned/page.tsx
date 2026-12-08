import { BackButton } from "@/components/primitives/back-button";
import { Background } from "@/components/primitives/background";
import { PatternEdgeFade } from "@/components/primitives/pattern-edge-fade";
import { Text } from "@/components/primitives/text";
import { getEvents } from "@/features/event/services/getEvents";
import { PinnedItemsView } from "@/features/pinning/components/pinned-items-view";
import { pinnedTab } from "@/features/pinning/services/pinned-tab";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { readStringParam } from "@/lib/search-params";

import { PinnedTabNav } from "./_components/pinned-tab-nav";

export default async function PinnedPage({ searchParams }: PageProps<"/pinned">) {
  const query = await searchParams;
  const tournamentId = readStringParam(query, "tournamentId");
  // Pins save only ids, so the event names their rows show are looked up here, once.
  const events = tournamentId ? await getEvents(tournamentId) : [];
  const eventNames = Object.fromEntries(events.map(({ id, name }) => [id, name]));
  const tournamentHref = tournamentId ? `/tournaments/${encodeURIComponent(tournamentId)}` : "/tournaments";
  const backHref = safeRedirectPath(readStringParam(query, "from"), tournamentHref);

  return (
    <main className="flex w-full flex-1 flex-col pt-4 font-manrope">
      <div className="mx-auto flex w-full max-w-mobile flex-col gap-4 px-4 lg:max-w-none lg:px-10">
        <BackButton href={backHref} className="self-start" />
        <Text as="h1" variant="title">
          View Pins
        </Text>
        <PinnedTabNav />
      </div>
      {/* The pattern starts under the tabs and spans the screen through its padding below laptops, so it isn't clipped to the column. */}
      <div className="relative isolate flex flex-1 flex-col px-[max(--spacing(4),calc((100%-var(--container-mobile))/2+--spacing(4)))] pt-4 pb-20 lg:px-10">
        <Background version={5} className="opacity-50" />
        <PatternEdgeFade />
        <PinnedItemsView
          tournamentId={tournamentId || undefined}
          eventNames={eventNames}
          tab={pinnedTab(readStringParam(query, "tab"))}
        />
      </div>
    </main>
  );
}
