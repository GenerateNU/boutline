import { Text } from "@/components/primitives/text";
import { RefereeBoutButton } from "@/features/referee-mode/components/referee-bout-button";
import { RefereedBout } from "@/features/referee-mode/types/refereed-bout";
import { BoutCard } from "@/app/tournaments/[tournamentId]/events/[eventId]/tableau/_components/bout-card";
import { boutTitle } from "@/app/tournaments/[tournamentId]/events/[eventId]/tableau/_components/tableau-utils";
import { TableauBout, TableauRound } from "@/app/tournaments/[tournamentId]/events/[eventId]/_types/tableau";

interface AdminTableauBoutListProps {
  rounds: TableauRound[];
  refereeBasePath: string;
}

function toRefereedBout({ id, status, top, bottom }: TableauBout): RefereedBout {
  return {
    id,
    status,
    sides: [
      { competitorId: top.id, name: `${top.firstName} ${top.lastName}` },
      { competitorId: bottom.id, name: `${bottom.firstName} ${bottom.lastName}` },
    ],
  };
}

interface RoundBoutsProps {
  round: TableauRound;
  refereeBasePath: string;
}

function RoundBouts({ round, refereeBasePath }: RoundBoutsProps) {
  return (
    <div className="flex flex-col gap-3">
      <Text variant="subtitle">{round.name}</Text>
      <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] lg:items-start">
        {round.bouts.map((bout) => (
          <li key={bout.id} className="flex flex-col gap-2">
            <BoutCard bout={bout} title={boutTitle(round, bout.number)} />
            {bout.status !== "ended" && (
              <RefereeBoutButton
                bout={toRefereedBout(bout)}
                refereePath={`${refereeBasePath}/${bout.id}/referee`}
                label={bout.status === "active" ? "Continue Match" : "Start Match"}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AdminTableauBoutList({ rounds, refereeBasePath }: AdminTableauBoutListProps) {
  return (
    <div className="flex flex-col gap-6">
      {rounds
        .filter((round) => round.bouts.length > 0)
        .map((round) => (
          <RoundBouts key={round.id} round={round} refereeBasePath={refereeBasePath} />
        ))}
    </div>
  );
}

export { AdminTableauBoutList };
