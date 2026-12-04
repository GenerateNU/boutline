import { ActiveFilterChips } from "@/components/primitives/active-filter-chips";
import { getSessionToken } from "@/features/auth/services/session";
import { getEvents } from "@/features/event/services/getEvents";
import { getReferees } from "@/features/referee/services/getReferees";
import type { RefereeStatus } from "@/features/referee/types/referee";
import { SearchForm } from "@/features/tournament/components/search-form";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { readStringParam } from "@/lib/search-params";

import { RefereeFilterSheet } from "./_components/referee-filter-sheet";
import { RefereeRoster } from "./_components/referee-roster";
import { getTournamentPools } from "./_services/get-tournament-pools";

const PAGE_SIZE = 20;

const STATUS_LABELS: Record<RefereeStatus, string> = {
  available: "Available",
  scheduled: "Scheduled",
  occupied: "Occupied",
};
const STATUSES = Object.keys(STATUS_LABELS) as RefereeStatus[];

// Emails are personally identifiable information, and managing PII is out of scope
// for #350, so searching and autofilling by email stays off until it's handled.
// Turning this on shows the Email filter to the tournament's admins.
const PII_EMAIL_SEARCH_ENABLED = false;

export default async function RefereesTab({
  params,
  searchParams,
}: PageProps<"/admin/tournaments/[tournamentId]/referees">) {
  const [{ tournamentId }, query] = await Promise.all([params, searchParams]);

  const search = readStringParam(query, "q");
  const basePath = `/admin/tournaments/${tournamentId}/referees`;

  const [role, tournamentEvents, token] = await Promise.all([
    getTournamentRole(tournamentId),
    getEvents(tournamentId),
    getSessionToken(),
  ]);
  const events = await getTournamentPools(tournamentEvents);
  // Only admins may search emails. Each id must exist in this tournament and sit under the
  // one above it, as the filter sheet picks them, so a stale or hand-edited URL narrows
  // nothing instead of failing the page, and clearing a parent's chip drops its children.
  const isAdmin = role === "admin";
  const canSearchEmails = isAdmin && PII_EMAIL_SEARCH_ENABLED;
  const email = canSearchEmails ? readStringParam(query, "email") : "";
  const status = STATUSES.find((value) => value === readStringParam(query, "status"));
  const event = events.find(({ id }) => id === readStringParam(query, "event"));
  const pool = event?.pools.find(({ id }) => id === readStringParam(query, "pool"));
  const bout = pool?.bouts.find(({ id }) => id === readStringParam(query, "bout"));

  const filters = { query: search, email, status, event: event?.id, pool: pool?.id, bout: bout?.id };
  const { data, total, limit } = await getReferees(tournamentId, PAGE_SIZE, 0, filters, token);
  const filtered = Boolean(search || email || status || event);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <SearchForm action={basePath} label="Search referees" placeholder="Search referees" defaultValue={search} />
        <RefereeFilterSheet tournamentId={tournamentId} canSearchEmails={canSearchEmails} events={events} />
      </div>
      <ActiveFilterChips
        filters={[
          { param: "email", name: "Email", value: email },
          { param: "status", name: "Status", value: status && STATUS_LABELS[status] },
          { param: "event", name: "Event", value: event?.name },
          { param: "pool", name: "Pool", value: pool?.label },
          { param: "bout", name: "Bout", value: bout?.label },
        ]}
      />
      <RefereeRoster
        tournamentId={tournamentId}
        referees={data}
        total={total}
        pageSize={limit}
        filters={filters}
        events={events}
        canManage={isAdmin}
        emptyMessage={filtered ? "No referees match these filters." : "No referees yet."}
      />
    </div>
  );
}
