import type { TableauBout, TableauRound } from "@/features/tableau/types/tableau";

export function boutTitle(round: TableauRound, number: number): string {
  return round.size === 2 ? round.boutName : `${round.boutName} ${number}`;
}

// A bout matches when either fencer's name or club contains the search text.
export function matchesQuery(bout: TableauBout, query: string): boolean {
  const search = query.trim().toLowerCase();
  if (search === "") {
    return true;
  }
  return [bout.top, bout.bottom].some(
    (fencer) =>
      `${fencer.firstName} ${fencer.lastName}`.toLowerCase().includes(search) ||
      fencer.club.toLowerCase().includes(search),
  );
}