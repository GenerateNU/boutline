export interface Anchor {
  label: string;
  point: string;
}

export interface LocationQuery {
  query: string;
  suggestions: { value: string; label: string }[] | null;
  failed: boolean;
  loading: boolean;
  change: (value: string) => void;
}
