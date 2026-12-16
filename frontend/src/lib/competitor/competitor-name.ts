import type { Competitor } from "@/types/competitor";

export function competitorName({ firstName, lastName }: Pick<Competitor, "firstName" | "lastName">): string {
  return `${firstName} ${lastName}`;
}
