import type { Pin } from "@/features/pinning/types/pinning";

export interface PinnedFirstEntry {
  key: string;
  // What pinned entries are sorted by.
  label: string;
  pin: Pin;
  node: React.ReactNode;
}
