import type { BoutStatus } from "@/features/bout/types/bout";

export interface RefereedBoutSide {
  competitorId: string;
  name: string;
}

export interface RefereedBout {
  id: string;
  status: BoutStatus;
  sides: [RefereedBoutSide, RefereedBoutSide];
}
