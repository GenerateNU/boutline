import { BackButton } from "@/components/primitives/back-button";
import { Background } from "@/components/primitives/background";
import { Text } from "@/components/primitives/text";
import { getEvents } from "@/features/event/services/get-events";
import { PinnedItemsView } from "@/features/pinning/components/pinned-items-view";
import { pinnedTab } from "@/features/pinning/services/pinned-tab";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { readStringParam } from "@/lib/search-params";

import { PinnedTabNav } from "@/features/pinning/components/pinned-tab-nav";

export default async function PinnedPage({ searchParams }: PageProps<"/pinned">) {
  const query = await searchParams;
  const tournamentId = readStringParam(query, "tournamentId");
  // Pins save only ids, so the event names their rows show are looked up here, once.
  const events = tournamentId ? await getEvents(tournamentId) : [];
  const eventNames = Object.fromEntries(events.map(({ id, name }) => [id, name]));
  const tournamentHref = tournamentId ? `/tournaments/${encodeURIComponent(tournamentId)}` : "/tournaments";
  const backHref = safeRedirectPath(readStringParam(query, "from"), tournamentHref);

  return (
    // Spans the screen through its padding below laptops, so the pattern isn't clipped to the column.
    <main className="relative isolate flex w-full flex-1 flex-col gap-4 px-[max(--spacing(4),calc((100%-var(--container-mobile))/2+--spacing(4)))] pt-4 pb-20 font-manrope lg:px-10">
      <Background version={5} className="opacity-25" />
      <BackButton href={backHref} className="self-start" />
      <Text as="h1" variant="title">
        View Pins
      </Text>
      <PinnedTabNav />
      <PinnedItemsView
        tournamentId={tournamentId || undefined}
        eventNames={eventNames}
        tab={pinnedTab(readStringParam(query, "tab"))}
      />
    </main>
  );
}
