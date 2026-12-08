interface BoutInfoCell {
  label: string;
  value: string | number;
}

interface BoutInfoGridProps {
  cells: BoutInfoCell[];
}

export function BoutInfoGrid({ cells }: BoutInfoGridProps) {
  return (
    <div className="grid grid-cols-3 divide-x divide-outline rounded-md border border-outline">
      {cells.map(({ label, value }) => (
        <div key={label} className="flex flex-col px-3 py-2">
          <span className="text-sm font-bold">{value}</span>
          <span className="text-xs text-neutral-secondary">{label}</span>
        </div>
      ))}
    </div>
  );
}
