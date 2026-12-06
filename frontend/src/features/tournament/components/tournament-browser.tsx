import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { CalendarButton } from "@/features/tournament/components/calendar-button";
import { FilterSheet } from "@/features/tournament/components/filter-sheet";
import { SearchForm } from "@/features/tournament/components/search-form";
import { TournamentList } from "@/features/tournament/components/tournament-list";
import { TournamentListHeading } from "@/features/tournament/components/tournament-list-heading";
import { stateName } from "@/features/location/lib/us-states";
import { statusLabels } from "@/features/tournament/components/tournament-status-badge";
import { countryName } from "@/features/tournament/lib/country-name";
import { formatDateLabel } from "@/features/tournament/lib/date-param";
import { parseTournamentFilters } from "@/features/tournament/lib/tournament-filters";
import { getTournaments } from "@/features/tournament/services/getTournaments";
import { TournamentVisibility } from "@/features/tournament/types/tournament";

// A desktop grid shows about 28 cards a screen, so a page of 36 fills it in one
// request. The server can't see the screen, so phones get 36 too.
const PAGE_SIZE = 36;

interface TournamentBrowserProps {
  basePath: string;
  query: Record<string, string | string[] | undefined>;
  visibility?: TournamentVisibility;
}

async function TournamentBrowser({
  basePath,
  query,
  visibility,
}: TournamentBrowserProps) {
  const { status, date, search, tz, club, country, state, near, radiusMi, nearLabel } =
    parseTournamentFilters(query);
  const filters = {
    query: search,
    status,
    visibility,
    date,
    timeZone: tz,
    club,
    country,
    state,
    near,
    radiusMi,
  };

  const { data, total, limit } = await getTournaments(PAGE_SIZE, 0, filters);

  const activeFilters = [
    { param: "date", name: "Date", value: date && formatDateLabel(date, "MMM d") },
    { param: "status", name: "Status", value: status && statusLabels[status] },
    { param: "state", name: "State", value: state && stateName(state) },
    // A label means a searched place; its absence means the viewer's own
    // position, so one optional param tells the two origins apart.
    {
      param: ["near", "radius_mi", "near_label"],
      name: "Within",
      value: near ? `${radiusMi} mi of ${nearLabel ?? "me"}` : undefined,
    },
    { param: "club", name: "Club", value: club },
    { param: "country", name: "Country", value: country && countryName(country) },
  ];

  return (
    <main className="mx-auto flex w-full max-w-mobile flex-1 flex-col bg-background pb-5 font-manrope lg:max-w-none lg:px-5">
      {/* Phones: search above heading. */}
      <TournamentListHeading date={date} className="lg:pt-3.5" />

      <div className="flex items-center gap-2.5 px-5 pt-3.5 pb-2.5 max-lg:order-first lg:max-w-mobile lg:pt-2.5">
        <SearchForm
          action={basePath}
          label="Search tournaments"
          placeholder="Search tournaments and clubs"
          defaultValue={search}
        />
        <FilterSheet visibility={visibility} />
        <CalendarButton framed submitLabel="Show Tournaments" className="hidden lg:inline-flex" />
      </div>

      <ActiveFilterChips className="px-5 pb-2.5 max-lg:order-first" filters={activeFilters} />

      {data.length === 0 && (
        <p className="px-5 pt-2.5 text-sm text-neutral-secondary">
          {search
            ? `No tournaments match "${search}".`
            : "No tournaments found."}
        </p>
      )}

      <TournamentList
        className="px-5 pt-2.5"
        tournaments={data}
        total={total}
        pageSize={limit}
        filters={filters}
      />
    </main>
  );
}

export { TournamentBrowser };
