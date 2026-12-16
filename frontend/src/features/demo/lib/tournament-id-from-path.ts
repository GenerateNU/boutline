const TOURNAMENT_PATH = /^\/(?:admin\/)?tournaments\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\/|$)/i;

export function tournamentIdFromPath(pathname: string): string | null {
  return TOURNAMENT_PATH.exec(pathname)?.[1] ?? null;
}
