export function eventPagePath(localId: string) {
  return `/admin/tournaments/new/event?id=${encodeURIComponent(localId)}`;
}
