import { NO_RATING, RATING_CHOICES } from "@/features/competitor/lib/fencer-filters";

// A fencer always has a rating, so None isn't offered here.
export const RATINGS = RATING_CHOICES.filter(({ value }) => value !== NO_RATING);
