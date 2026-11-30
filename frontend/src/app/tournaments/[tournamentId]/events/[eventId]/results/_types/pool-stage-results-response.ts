import type { ListResponse } from "@/types/list-response";
import type { ResultStatus } from "./qualifying-results";

export interface PoolStageResultResponse {
  place: number;
  victories: number;
  matches: number;
  victory_ratio: number;
  touches_scored: number;
  touches_received: number;
  indicator: number;
  competitor_id: string;
  first_name: string;
  last_name: string;
  club: string | null;
  rating: string;
  rating_year: number | null;
  pool_number: number;
  strip: string | null;
  status: ResultStatus;
}

export type PoolStageResultListResponse = ListResponse<PoolStageResultResponse>;
