import { TableauBout, TableauRound } from "@/features/tableau/types/tableau";
import { BoutCard } from "@/features/tableau/components/bout-card";
import { boutTitle, matchesQuery } from "@/features/tableau/lib/tableau-utils";

interface TableauListItemProps {
  bout: TableauBout;
  round: TableauRound;
  nextRound?: TableauRound;
}

function TableauListItem({
  bout,
  round,
  nextRound,
}: TableauListItemProps) {
  const nextLabel =
    nextRound && boutTitle(nextRound, Math.ceil(bout.number / 2));
  return (
    <li>
      <BoutCard
        bout={bout}
        title={boutTitle(round, bout.number)}
        roundName={round.name}
        nextLabel={nextLabel}
      />
    </li>
  );
}

interface TableauListProps {
  rounds: TableauRound[];
  selectedRoundId: string;
  query: string;
}

function TableauList({
  rounds,
  selectedRoundId,
  query,
}: TableauListProps) {
  const roundIndex = Math.max(
    rounds.findIndex((round) => round.id === selectedRoundId),
    0,
  );
  const round = rounds[roundIndex];
  const nextRound = rounds[roundIndex + 1];
  const bouts = round.bouts.filter((bout) => matchesQuery(bout, query));

  if (round.bouts.length === 0) {
    return (
      <p className="py-8 text-center text-muted-foreground lg:text-left">
        No bouts in this round yet.
      </p>
    );
  }
  if (bouts.length === 0) {
    return (
      <p className="py-8 text-center text-muted-foreground lg:text-left">
        No bouts match your search.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-[repeat(auto-fill,22rem)]">
      {bouts.map((bout) => (
        <TableauListItem
          key={bout.id}
          bout={bout}
          round={round}
          nextRound={nextRound}
        />
      ))}
    </ul>
  );
}

export { TableauList };
