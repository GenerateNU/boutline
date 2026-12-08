import { Background } from "@/components/primitives/background";
import { PatternEdgeFade } from "@/components/primitives/pattern-edge-fade";
import { getSessionToken } from "@/features/auth/services/session";
import { CreateTournamentCard } from "@/features/tournament/components/create-tournament-card";
import { StatusTabs } from "@/features/tournament/components/status-tabs";
import { TournamentList } from "@/features/tournament/components/tournament-list";
import {
  parseTournamentFilters,
  TOURNAMENT_PAGE_SIZE,
} from "@/features/tournament/lib/tournament-filters";
import { getTournaments } from "@/features/tournament/services/getTournaments";

const BASE_PATH = "/admin/tournaments";

interface AdminTournamentBrowserProps {
  query: Record<string, string | string[] | undefined>;
}

async function AdminTournamentBrowser({ query }: AdminTournamentBrowserProps) {
  const { status } = parseTournamentFilters(query);
  const filters = { status, mine: true };
  const token = await getSessionToken();
  const { data, total, limit } = await getTournaments(TOURNAMENT_PAGE_SIZE, 0, filters, token);

  return (
    <main className="mx-auto flex w-full max-w-mobile flex-1 flex-col gap-5 px-5 pt-5 pb-6 font-manrope lg:max-w-none lg:px-10">
      <CreateTournamentCard />

      <div className="flex flex-col gap-1.25 pt-1.25 lg:max-w-mobile">
        <h1 className="px-1 text-xl font-semibold text-obsidian">
          Manage Tournaments
        </h1>
        <StatusTabs basePath={BASE_PATH} status={status} />
      </div>

      {/* The pattern starts right under the tabs and runs edge to edge to the bottom of the page. */}
      <section className="relative isolate -mx-5 -mt-5 -mb-6 flex flex-1 flex-col gap-5 px-5 pt-5 pb-6 lg:-mx-10 lg:px-10">
        <Background version={3} className="opacity-25" />
        <PatternEdgeFade />
        {data.length === 0 && <p className="text-sm text-neutral-secondary">No tournaments found.</p>}
        <TournamentList tournaments={data} total={total} pageSize={limit} filters={filters} admin />
      </section>
    </main>
  );
}

export { AdminTournamentBrowser };
