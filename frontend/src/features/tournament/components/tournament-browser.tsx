import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { Pagination } from "@/components/primitives/pagination";
import { TimeGroup, TimeGroupList } from "@/components/primitives/time-group";
import { CalendarButton } from "@/features/tournament/components/calendar-button";
import { FilterSheet } from "@/features/tournament/components/filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";
import { TournamentCard } from "@/features/tournament/components/tournament-card";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { countryName } from "@/features/tournament/lib/country-name";
import {
  parseTournamentFilters,
  TOURNAMENT_PAGE_SIZE,
} from "@/features/tournament/lib/tournament-filters";
import {
  formatStartTime,
  groupByStartTime,
} from "@/features/tournament/lib/tournament-time-groups";
import { getTournaments } from "@/features/tournament/services/getTournaments";
import { Tournament, TournamentVisibility } from "@/features/tournament/types/tournament";

interface TournamentBrowserProps {
  basePath: string;
  query: Record<string, string | string[] | undefined>;
  visibility?: TournamentVisibility;
}

interface TournamentItemsProps {
  tournaments: Tournament[];
}

function TournamentItems({ tournaments }: TournamentItemsProps) {
  return tournaments.map((tournament) => (
    <li key={tournament.id}>
      <TournamentCard tournament={tournament} />
    </li>
  ));
}

async function TournamentBrowser({
  basePath,
  query,
  visibility,
}: TournamentBrowserProps) {
  const { offset, status, date, search, tz, club, country } =
    parseTournamentFilters(query);

  const { data, total, limit } = await getTournaments(TOURNAMENT_PAGE_SIZE, offset, {
    query: search,
    status,
    visibility,
    date,
    timeZone: tz,
    club,
    country,
  });

  const activeFilters = [
    { param: "status", name: "Status", value: status && statusLabels[status] },
    { param: "club", name: "Club", value: club },
    { param: "country", name: "Country", value: country && countryName(country) },
  ];

  return (
    <main className="mx-auto flex w-full max-w-mobile flex-1 flex-col bg-background pb-5 font-manrope lg:max-w-none lg:px-5">
      <div className="flex items-center gap-2.5 px-5 pt-3.5 pb-2.5 lg:max-w-mobile">
        <SearchForm
          action={basePath}
          label="Search tournaments"
          placeholder="Search tournaments and clubs"
          defaultValue={search}
        />
        <FilterSheet visibility={visibility} />
      </div>

      <ActiveFilterChips className="px-5 pb-2.5" filters={activeFilters} />

      <div className="flex items-center justify-between px-6 py-1.25">
        <h1 className="text-xl font-semibold text-obsidian">Tournaments</h1>
        <CalendarButton submitLabel="Show Tournaments" />
      </div>

      {data.length === 0 && (
        <p className="px-5 pt-2.5 text-sm text-neutral-secondary">
          {search
            ? `No tournaments match "${search}".`
            : "No tournaments found."}
        </p>
      )}

      <div className="px-5 pt-2.5">
        {date ? (
          <div className="flex flex-col gap-5">
            {groupByStartTime(data).map(({ startTime, tournaments }) => (
              <TimeGroup
                key={startTime ?? "tbc"}
                title={startTime ? formatStartTime(startTime, tz) : "Time TBC"}
              >
                <TournamentItems tournaments={tournaments} />
              </TimeGroup>
            ))}
          </div>
        ) : (
          <TimeGroupList className="gap-5">
            <TournamentItems tournaments={data} />
          </TimeGroupList>
        )}
      </div>

      <div className="px-5 pt-5">
        <Pagination
          total={total}
          limit={limit}
          offset={offset}
          basePath={basePath}
          params={{
            q: search,
            status,
            club,
            country,
            date,
            tz: date ? tz : undefined,
          }}
        />
      </div>
    </main>
  );
}

export { TournamentBrowser };
