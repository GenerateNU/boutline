export interface ActiveFilter<P extends string = string> {
  // Chip may be tied to multiple params
  param: P | P[];
  name: string;
  value?: string;
}
