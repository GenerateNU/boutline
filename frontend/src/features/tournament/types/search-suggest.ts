export type SuggestKind = "fencers" | "clubs";

export interface SearchSuggestSource {
  kind: SuggestKind;
  href: string;
}

export interface SuggestionSectionData {
  source: SearchSuggestSource;
  names: string[];
}
