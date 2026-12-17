import { FilterChips } from "@/components/primitives/filter-chips";

import { poolFilterChips, withoutPoolFilter } from "@/features/pool/lib/pool-filter-chips";
import { PoolFilters } from "@/features/pool/types/pool-filters";

interface PoolFilterChipsProps {
  filters: PoolFilters;
  onChange: (filters: PoolFilters) => void;
}

export function PoolFilterChips({ filters, onChange }: PoolFilterChipsProps) {
  return (
    // 10px each side, like the tournament home.
    <FilterChips
      filters={poolFilterChips(filters)}
      onRemove={(param) => onChange(withoutPoolFilter(filters, param))}
      className="-my-3.5"
    />
  );
}
