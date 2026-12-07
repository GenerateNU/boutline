import Link from "next/link";

import { Card, CardTitle } from "@/components/primitives/card";
import { Text } from "@/components/primitives/text";

import { DemoScenarioResult } from "../_types/demo-scenario";

interface DemoResultCardProps {
  result: DemoScenarioResult;
}

export function DemoResultCard({ result }: DemoResultCardProps) {
  const tournamentPath = `/admin/tournaments/${result.tournament_id}`;
  const eventPath = `${tournamentPath}/events/${result.event_id}`;
  const { pool_id: poolId, bout_id: boutId } = result.focus;
  const links = [
    { label: "Tournament dashboard", href: tournamentPath },
    { label: "Event dashboard", href: eventPath },
    poolId && { label: "Pool to referee", href: `${eventPath}/pools/${poolId}` },
    boutId && {
      label: "Bout referee screen",
      href: `/tournaments/${result.tournament_id}/events/${result.event_id}/bout/${boutId}/referee`,
    },
  ].filter((link) => !!link);

  return (
    <Card>
      <CardTitle className="text-lg">{result.name}</CardTitle>
      <div>
        <Text variant="caption">Join code for spectator devices</Text>
        <p aria-label="Join code" className="font-mono text-4xl font-semibold tracking-widest text-obsidian">
          {result.code}
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {links.map(({ label, href }) => (
          <li key={href}>
            <Link href={href} className="text-sm font-medium text-blue underline-offset-2 hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <Text variant="muted">On the referee phone, sign in as {result.referee_email}</Text>
    </Card>
  );
}
