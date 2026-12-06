import { cn } from "cn";

import { Chip } from "@/components/primitives/chip";

interface ActiveFilter<P extends string = string> {
  // A chip backed by more than one param (e.g. a radius and its label) clears
  // them all together, since they only mean anything as a group.
  param: P | P[];
  name: string;
  value?: string;
}

interface FilterChipsProps<P extends string> {
  filters: ActiveFilter<P>[];
  onRemove: (param: P | P[]) => void;
  className?: string;
}

function FilterChips<P extends string>({ filters, onRemove, className }: FilterChipsProps<P>) {
  const active = filters.filter((filter) => filter.value);

  if (active.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Active filters" className={cn("flex flex-wrap gap-2", className)}>
      {active.map(({ param, name, value }) => (
        <li key={Array.isArray(param) ? param[0] : param}>
          <Chip onDismiss={() => onRemove(param)} dismissLabel={`Remove ${name}: ${value}`}>
            {name}: {value}
          </Chip>
        </li>
      ))}
    </ul>
  );
}

export { FilterChips };
export type { ActiveFilter };
