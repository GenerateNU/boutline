export type PinnedSectionKind = "fencers" | "clubs" | "pools" | "tableaus" | "bouts";
export type PinnedTab = "all" | PinnedSectionKind;

export interface PinnedTabOption {
  tab: PinnedTab;
  label: string;
}

export const PINNED_SECTION_TITLES: Record<PinnedSectionKind, string> = {
  fencers: "Fencers",
  clubs: "Clubs",
  pools: "Pools",
  tableaus: "Tableaus",
  bouts: "Bouts",
};

const SECTION_KINDS = Object.keys(PINNED_SECTION_TITLES) as PinnedSectionKind[];

export const PINNED_TABS: PinnedTabOption[] = [
  { tab: "all", label: "All" },
  ...SECTION_KINDS.map((kind) => ({ tab: kind, label: PINNED_SECTION_TITLES[kind] })),
];

// Anything but a known ?tab= shows All, so a stale or mistyped link still lands on a tab.
export function pinnedTab(value: string | null | undefined): PinnedTab {
  return SECTION_KINDS.find((kind) => kind === value) ?? "all";
}

export function pinnedSections(tab: PinnedTab): PinnedSectionKind[] {
  return tab === "all" ? SECTION_KINDS : [tab];
}
