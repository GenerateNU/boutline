import { notFound } from "next/navigation";

import { Section } from "@/components/primitives/section";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/primitives/tabs";
import { hasTableauBegun } from "@/features/direct-elimination/lib/has-tableau-begun";
import { getEventDirectElimination } from "@/features/direct-elimination/services/get-event-direct-elimination";
import { EndPoolStageButton } from "@/features/pool-stage/components/end-pool-stage-button";
import { getEventPoolStage } from "@/features/pool-stage/services/get-event-pool-stage";
import { getTournamentRole } from "@/features/tournament/services/getTournamentRole";
import { optionalRequest } from "@/services/optional-request";
import { getFinalPlacings, getPoolResults } from "../_services/results";
import { DeStandings } from "./_components/de-standings";
import { PoolStandings } from "./_components/pool-standings";

interface ResultsTabProps
  extends PageProps<"/tournaments/[tournamentId]/events/[eventId]/results"> {}

export default async function ResultsTab({ params }: ResultsTabProps) {
  const { tournamentId, eventId } = await params;
  const fencerBasePath = `/tournaments/${tournamentId}/events/${eventId}/fencers`;
  const [role, poolStage, directElimination] = await Promise.all([
    optionalRequest(getTournamentRole(tournamentId)),
    optionalRequest(getEventPoolStage(eventId)),
    getEventDirectElimination(eventId),
  ]);
  if (!hasTableauBegun(directElimination)) {
    notFound();
  }
  // The backend refuses non-admins anyway; this only hides a button they can't use.
  const endPoolStage = role === "admin" && poolStage?.status === "active" && (
    <EndPoolStageButton
      poolStageId={poolStage.id}
      redirectTo={`/admin/tournaments/${tournamentId}/events/${eventId}`}
    />
  );

  return (
    <Section title="Results">
      <p className="text-sm text-muted-foreground">
        Placeholder results — the same for every event until the results API exists.
      </p>

      <Tabs defaultValue="post-pool">
        <TabsList>
          <TabsTrigger value="post-pool">Post-pool standings</TabsTrigger>
          <TabsTrigger value="post-de">Post-DE standings</TabsTrigger>
        </TabsList>
        <TabsContent value="post-pool" className="pt-2">
          <PoolStandings
            standings={getPoolResults()}
            fencerBasePath={fencerBasePath}
            action={endPoolStage}
          />
        </TabsContent>
        <TabsContent value="post-de" className="pt-2">
          <DeStandings placings={getFinalPlacings()} fencerBasePath={fencerBasePath} />
        </TabsContent>
      </Tabs>
    </Section>
  );
}
