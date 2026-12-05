export interface ProposedFencer {
  competitor_id: string;
  first_name: string;
  last_name: string;
  rating: string;
  team: string;
}

export interface ProposedPool {
  number: number;
  fencers: ProposedFencer[];
}
