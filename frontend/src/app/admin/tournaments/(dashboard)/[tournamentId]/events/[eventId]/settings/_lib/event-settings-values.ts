import { joinUtcStartTime, splitUtcStartTime } from "@/lib/start-time-fields";
import type { EventUpdate } from "@/features/event/services/update-event";
import type {
  EventAgeCategory,
  EventGender,
  EventRatingLimit,
  EventType,
  EventWeapon,
  TournamentEvent,
} from "@/features/event/types/event";
import { MAX_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import type { PoolStage } from "@/features/pool-stage/types/pool-stage";

export interface EventSettingsSource {
  event: TournamentEvent;
  poolStage: PoolStage | null;
}

export interface EventSettingsValues {
  type: EventType | "";
  date: Date | undefined;
  time: string;
  weapon: EventWeapon | "";
  gender: EventGender | "";
  ageCategory: EventAgeCategory | "";
  ratingLimit: EventRatingLimit | "";
  maxPerPool: number;
}

// Proposals cap pools at MAX_FENCERS_PER_POOL whatever the stage allows, so a larger stored value reads as that cap.
export function poolSizeOf(poolStage: PoolStage | null) {
  return Math.min(poolStage?.max_competitor_per_pool ?? MAX_FENCERS_PER_POOL, MAX_FENCERS_PER_POOL);
}

export function valuesFrom({ event, poolStage }: EventSettingsSource): EventSettingsValues {
  return {
    type: event.type ?? "",
    ...splitUtcStartTime(event.start_time),
    weapon: event.weapon ?? "",
    gender: event.gender ?? "",
    ageCategory: event.age_category ?? "",
    ratingLimit: event.rating_limit ?? "",
    maxPerPool: poolSizeOf(poolStage),
  };
}

export function updateFrom(values: EventSettingsValues, event: TournamentEvent): EventUpdate {
  const clear: NonNullable<EventUpdate["clear"]> = [];
  if (!values.type && event.type) {
    clear.push("type");
  }
  if (!values.ageCategory && event.age_category) {
    clear.push("age_category");
  }
  return {
    start_time: values.date && values.time ? joinUtcStartTime(values.date, values.time) : undefined,
    type: values.type || undefined,
    weapon: values.weapon || undefined,
    gender: values.gender || undefined,
    age_category: values.ageCategory || undefined,
    rating_limit: values.ratingLimit || undefined,
    clear: clear.length > 0 ? clear : undefined,
  };
}
