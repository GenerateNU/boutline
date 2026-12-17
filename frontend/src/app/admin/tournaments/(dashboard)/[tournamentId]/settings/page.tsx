import { notFound } from "next/navigation";

import { getTournament } from "@/features/tournament/services/get-tournament";
import { getTournamentRole } from "@/features/tournament/services/get-tournament-role";

import { TournamentSettingsForm } from "@/features/tournament/components/tournament-settings-form";

export default async function SettingsTab({
  params,
}: PageProps<"/admin/tournaments/[tournamentId]/settings">) {
  const { tournamentId } = await params;
  const [tournament, role] = await Promise.all([
    getTournament(tournamentId),
    getTournamentRole(tournamentId),
  ]);
  if (!tournament) {
    notFound();
  }

  return <TournamentSettingsForm tournament={tournament} canManage={role === "admin"} />;
}
