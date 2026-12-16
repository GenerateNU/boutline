import { redirect } from "next/navigation";

// The dashboard has no overview tab, so the bare URL lands on the first tab.
export default async function TournamentDashboardPage({
  params,
}: PageProps<"/admin/tournaments/[tournamentId]">) {
  const { tournamentId } = await params;
  redirect(`/admin/tournaments/${tournamentId}/events`);
}
