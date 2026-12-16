export interface ProposedFencer {
  competitor_id: string;
  first_name: string;
  last_name: string;
  rating: string;
  rating_year: number | null;
  team: string;
}

export interface ProposedPool {
  number: number;
  fencers: ProposedFencer[];
}
