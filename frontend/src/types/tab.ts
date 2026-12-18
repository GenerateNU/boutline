// `segment` is a child directory of the layout rendering this nav; null is that layout's own page.
export interface Tab {
  label: string;
  segment: string | null;
}
