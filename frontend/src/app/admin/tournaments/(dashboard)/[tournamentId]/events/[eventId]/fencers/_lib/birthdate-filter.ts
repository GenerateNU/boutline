export function parseBirthdateFilter(value: string): string | undefined {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= new Date().toISOString().slice(0, 10) ? value : undefined;
}
